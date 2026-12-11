import { message, Modal } from 'antd';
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
import React from 'react';
import {
	getAppBrightness,
	getBranchId,
	getBranchMachine,
	getBranchMachineId,
	getBranchName,
	getBranchServerUrl,
	getCompanyName,
	getPriceCodeFeature,
	getScaleCOMPort,
} from 'utils/function';
import { AppSettingsForm, FormData } from './AppSettingsForm';

type Props = {
	onClose: () => void;
};

export const AppSettingsModal = ({ onClose }: Props) => {
	const handleSubmit = (formData: FormData) => {
		localStorage.setItem(APP_BRANCH_ID_KEY, _.toString(formData.branchId));
		localStorage.setItem(
			APP_BRANCH_MACHINE_ID_KEY,
			_.toString(formData.branchMachineId),
		);
		localStorage.setItem(APP_BRANCH_MACHINE_KEY, formData.branchMachine);
		localStorage.setItem(APP_BRANCH_NAME_KEY, formData.branchName);
		localStorage.setItem(APP_BRANCH_SERVER_URL_KEY, formData.branchServerUrl);
		localStorage.setItem(APP_BRIGHTNESS_KEY, formData.brightness);
		localStorage.setItem(APP_COMPANY_NAME_KEY, formData.companyName);
		localStorage.setItem(
			APP_PRICE_CODE_FEATURE_KEY,
			_.toString(formData.priceCodeFeature),
		);
		localStorage.setItem(APP_SCALE_COM_PORT_KEY, formData.scaleCOMPort);

		message.success('App settings were updated successfully');
		handleClose();
	};

	const handleClose = () => {
		const html = document.querySelector('html');

		if (html === null) {
			message.error('Unable to change brightness.');
			return;
		}

		html.style.filter = `brightness(${getAppBrightness()}%)`;
		onClose();
	};

	return (
		<Modal
			footer={null}
			title="App Settings"
			centered
			closable
			visible
			onCancel={handleClose}
		>
			<AppSettingsForm
				branchId={Number(getBranchId())}
				branchMachine={getBranchMachine()}
				branchMachineId={Number(getBranchMachineId())}
				branchName={getBranchName()}
				branchServerUrl={getBranchServerUrl()}
				brightness={getAppBrightness()}
				companyName={getCompanyName()}
				priceCodeFeature={getPriceCodeFeature()}
				scaleCOMPort={getScaleCOMPort()}
				onClose={handleClose}
				onSubmit={handleSubmit}
			/>
		</Modal>
	);
};
