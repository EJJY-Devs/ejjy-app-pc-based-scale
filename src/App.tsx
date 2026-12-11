import {
	REFETCH_SYNC_INTERVAL_MS,
	useBranchMachinePing,
	useSiteSettings,
} from 'ejjy-global';
import React, { useEffect } from 'react';
import { Route, Switch } from 'react-router-dom';
import Inactive from 'screens/Inactive';
import NetworkError from 'screens/NetworkError';
import { useInterval } from 'use-interval';
import {
	getBranchMachine,
	getBranchServerUrl,
	getScaleCOMPort,
} from 'utils/function';
import npmPackage from '../package.json';
import { AppIcons } from './components';
import { APP_TITLE } from './global/constants';
import { useConnect } from './hooks/useScale';
import './index.css';
import Main from './screens/Main';
const App = () => {
	// VARIABLES
	const branchMachine = getBranchMachine(true);
	const branchServerUrl = getBranchServerUrl();

	// CUSTOM HOOKS
	useSiteSettings({
		options: {
			staleTime: 0,
			notifyOnChangeProps: ['data'],
			refetchInterval: REFETCH_SYNC_INTERVAL_MS,
			refetchIntervalInBackground: true,
		},
	});
	// useInitializeData(); // TODO: Disable temporarily

	const { mutateAsync: pingBranchMachine } = useBranchMachinePing();
	const connectMutation = useConnect();

	useInterval(
		async () => {
			await pingBranchMachine({
				onlineBranchMachineId: branchMachine?.id,
				onlineApiUrlOverride: branchServerUrl as string,
			});
		},
		branchMachine?.id && branchServerUrl !== undefined ? 5000 : null,
	);

	useEffect(() => {
		document.title = `${APP_TITLE} (v${npmPackage.version})`;
	}, []);

	// Auto-connect to scale on app start
	useEffect(() => {
		const comPort = getScaleCOMPort();
		connectMutation.mutate(comPort, {
			onSuccess: () => {
				console.log(`Successfully connected to scale (${comPort})`);
			},
			onError: (error) => {
				console.error(`Failed to connect to scale (${comPort}):`, error);
			},
		});
	}, []);

	return (
		<>
			<AppIcons />

			<Switch>
				{/* <Route component={Login} path="/" exact /> */}
				<Route component={Main} path="/" exact />
				<Route component={NetworkError} path="/error" exact />
				<Route component={Inactive} path="/inactive" exact />
			</Switch>
		</>
	);
};

export default App;
