module.exports = function (scaleAndPrinterPath) {
	const express = require('express');
	const cors = require('cors');
	const fs = require('fs');
	const readline = require('readline');
	const { spawn } = require('child_process');
	const app = express();

	app.use(cors());
	app.use(express.json());
	const server = app.listen(5000, function () {
		console.log(`Express server listening on port ${server.address().port}`);
	});

	//-------------------------------------------------------------------
	// Scale and Printer exe
	//
	// Each command is written to the exe's stdin as one line tagged with an
	// id ("#12 getWeight"). The exe answers every command with exactly one
	// stdout line echoing that id ("#12 OK 0.115" or "#12 ERR <message>");
	// its logs go to stderr.
	//
	// Commands are sent one at a time through a queue and every command has
	// a timeout, so a slow print or a crashed exe can never leave a request
	// hanging. stdout/stderr each have a single listener for the lifetime of
	// the process (attaching listeners per request leaked memory).
	//-------------------------------------------------------------------
	const WEIGHT_TIMEOUT_MS = 2000;
	const COMMAND_TIMEOUT_MS = 5000;
	const PRINT_TIMEOUT_MS = 30000;
	const RESTART_DELAY_MS = 1000;
	const RESPONSE_REGEX = /^#(\d+) (OK|ERR)(?: (.*))?$/;

	let scaleProcess = null;
	let isExeMissing = false;
	let connectedPort = null; // Re-applied if the exe has to be restarted
	let nextCommandId = 1;
	let activeCommand = null;
	const commandQueue = [];

	const sendNextCommand = () => {
		if (activeCommand || !scaleProcess || commandQueue.length === 0) {
			return;
		}

		activeCommand = commandQueue.shift();
		scaleProcess.stdin.write(`#${activeCommand.id} ${activeCommand.text}\r\n`);
	};

	const finishCommand = (command, error, value) => {
		clearTimeout(command.timeoutId);

		const queueIndex = commandQueue.indexOf(command);
		if (queueIndex !== -1) {
			commandQueue.splice(queueIndex, 1);
		}
		if (activeCommand === command) {
			activeCommand = null;
		}

		if (error) {
			command.reject(error);
		} else {
			command.resolve(value);
		}

		sendNextCommand();
	};

	const sendCommand = (text, { timeoutMs = COMMAND_TIMEOUT_MS, first = false } = {}) =>
		new Promise((resolve, reject) => {
			if (isExeMissing) {
				reject(new Error('Cannot find exe file.'));
				return;
			}

			const command = { id: nextCommandId++, text, resolve, reject };
			command.timeoutId = setTimeout(() => {
				finishCommand(command, new Error(`Scale did not respond to "${text}" in time.`));
			}, timeoutMs);

			if (first) {
				commandQueue.unshift(command);
			} else {
				commandQueue.push(command);
			}
			sendNextCommand();
		});

	const handleOutputLine = (line) => {
		const match = RESPONSE_REGEX.exec(line.trim());
		if (!match) {
			console.log(`[scale] ${line}`);
			return;
		}

		const [, id, status, value = ''] = match;

		// Answers to commands that already timed out are ignored
		if (activeCommand && activeCommand.id === Number(id)) {
			const error = status === 'ERR' ? new Error(value || 'Scale command failed.') : null;
			finishCommand(activeCommand, error, value);
		}
	};

	const startScaleProcess = () => {
		const child = spawn(scaleAndPrinterPath, { detached: true });
		scaleProcess = child;

		readline.createInterface({ input: child.stdout }).on('line', handleOutputLine);
		readline
			.createInterface({ input: child.stderr })
			.on('line', (line) => console.log(`[scale] ${line}`));

		// Writing to an exe that just exited emits EPIPE, which would otherwise
		// be an uncaught exception.
		child.stdin.on('error', (error) => {
			console.error(`Scale stdin error: ${error.message}`);
		});
		child.on('error', (error) => {
			console.error(`Scale process error: ${error.message}`);
		});

		child.on('exit', (code) => {
			console.error(`Scale and Printer exe exited (code ${code}). Restarting...`);
			scaleProcess = null;
			if (activeCommand) {
				finishCommand(activeCommand, new Error('Scale and Printer exe exited.'));
			}

			setTimeout(() => {
				if (connectedPort) {
					sendCommand(`setPort ${connectedPort}`, { first: true }).catch((error) => {
						console.error(`Failed to reconnect to ${connectedPort}: ${error.message}`);
					});
				}
				startScaleProcess();
			}, RESTART_DELAY_MS);
		});

		sendNextCommand();
	};

	fs.stat(scaleAndPrinterPath, function (err) {
		if (err) {
			console.log('Cannot find exe file.');
			isExeMissing = true;
			[...commandQueue].forEach((command) => {
				finishCommand(command, new Error('Cannot find exe file.'));
			});
			return;
		}

		startScaleProcess();
	});

	// All /weight requests that arrive while a getWeight is in flight share
	// its answer, so they can never pile up in the queue.
	let weightRequest = null;
	const readWeight = () => {
		if (!weightRequest) {
			weightRequest = sendCommand('getWeight', { timeoutMs: WEIGHT_TIMEOUT_MS })
				.then((value) => {
					const weight = parseFloat(value);
					if (Number.isNaN(weight)) {
						throw new Error(`Invalid weight from scale: "${value}"`);
					}
					return weight;
				})
				.finally(() => {
					weightRequest = null;
				});
		}

		return weightRequest;
	};

	// Print, tare and zero respond true when done and false when they failed.
	const runCommand = (res, text, timeoutMs = COMMAND_TIMEOUT_MS) => {
		sendCommand(text, { timeoutMs })
			.then(() => res.json(true))
			.catch((error) => {
				console.error(`Scale command "${text}" failed: ${error.message}`);
				res.json(false);
			});
	};

	// Endpoints
	app.post('/connect', (req, res) => {
		const portToUse = req.body?.comPort || 'COM5'; // Default to COM5 if not specified

		console.log(`Attempting to connect to ${portToUse}`);

		sendCommand(`setPort ${portToUse}`)
			.then(() => {
				connectedPort = portToUse;
				res.json({
					success: true,
					message: `Successfully connected to ${portToUse}`,
					port: portToUse,
				});
			})
			.catch((error) => {
				res.status(400).json({
					success: false,
					message: `Failed to connect to ${portToUse}`,
					port: portToUse,
					error: error.message,
				});
			});
	});

	app.get('/weight', (req, res) => {
		readWeight()
			.then((weight) => res.json(weight))
			.catch((error) => res.status(503).json({ error: error.message }));
	});

	app.post('/print-product', (req, res) => {
		const { name, weight, price, totalPrice, code, branchName, companyName } =
			req.body ?? {};
		runCommand(
			res,
			`print ${name} ${weight} ${price} ${totalPrice} ${code} ${branchName} ${companyName}`,
			PRINT_TIMEOUT_MS,
		);
	});

	app.post('/print-transaction', (req, res) => {
		const { transactionId, totalPrice, branchName, companyName } = req.body ?? {};
		runCommand(
			res,
			`print ${transactionId} ${totalPrice} ${branchName} ${companyName}`,
			PRINT_TIMEOUT_MS,
		);
	});

	app.post('/print-total', (req, res) => {
		const { totalPrice, branchName, companyName } = req.body ?? {};
		runCommand(
			res,
			`printTotalOnly ${totalPrice} ${branchName} ${companyName}`,
			PRINT_TIMEOUT_MS,
		);
	});

	app.post('/tare', (req, res) => {
		runCommand(res, 'tare');
	});

	app.post('/zero', (req, res) => {
		runCommand(res, 'zero');
	});
};
