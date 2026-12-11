import {
	APP_BRANCH_ID_KEY,
	APP_BRANCH_MACHINE_ID_KEY,
	APP_BRANCH_MACHINE_KEY,
	APP_BRANCH_NAME_KEY,
	APP_BRANCH_SERVER_URL_KEY,
	APP_BRIGHTNESS_KEY,
	APP_COMPANY_NAME_KEY,
	APP_PRICE_CODE_FEATURE_KEY,
	APP_SCALE_COM_PORT_KEY,
} from 'global';
import _ from 'lodash';

// Local Storage Getters

export const getBranchName = () =>
	localStorage.getItem(APP_BRANCH_NAME_KEY) || 'Test Branch';

export const getBranchId = () => localStorage.getItem(APP_BRANCH_ID_KEY) || '0';

export const getBranchMachineId = () =>
	localStorage.getItem(APP_BRANCH_MACHINE_ID_KEY) || '0';

export const getBranchMachine = (isParsed = false) => {
	const branchMachine = localStorage.getItem(APP_BRANCH_MACHINE_KEY);
	if (isParsed) {
		if (!branchMachine) {
			return null; // or return a default object structure if needed
		}
		try {
			return JSON.parse(branchMachine);
		} catch (error) {
			console.error('Error parsing branch machine data:', error);
			return null;
		}
	}
	return branchMachine;
};

export const getBranchServerUrl = () => {
	return localStorage.getItem(APP_BRANCH_SERVER_URL_KEY) || undefined;
};

export const getAppBrightness = () => localStorage.getItem(APP_BRIGHTNESS_KEY);

export const getCompanyName = () =>
	localStorage.getItem(APP_COMPANY_NAME_KEY) || 'EJJY';

export const getPriceCodeFeature = () =>
	Number(localStorage.getItem(APP_PRICE_CODE_FEATURE_KEY));

export const getScaleCOMPort = () =>
	localStorage.getItem(APP_SCALE_COM_PORT_KEY) || 'COM5';

// Formats
export const formatZeroToO = (value: number | string) =>
	_.toString(value)?.replace(/0/g, 'O');

export const formatPrintDetails = (detail: string) => {
	let formattedDetail = '';

	if (detail) {
		formattedDetail = detail?.replace(/\s/g, '%');
	}

	return formattedDetail;
};

export const formatWeight = (weight: string | number): string =>
	(Math.floor(Number(weight) * 1000) / 1000).toFixed(3);
