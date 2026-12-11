import { AxiosResponse } from 'axios';
import { wrapServiceWithCatch } from 'ejjy-global';
import { AxiosErrorResponse } from 'ejjy-global/dist/services/interfaces';
import { useRef } from 'react';
import { UseMutationOptions, useMutation, useQuery } from 'react-query';
import { useHistory } from 'react-router-dom';
import { ScaleService } from 'services';
import {
	PrintProduct,
	PrintTotal,
	PrintTransaction,
} from 'services/ScaleService';
import { useWeightStore } from 'stores';
import { CamelCasedProperties } from 'type-fest';

// The scale only produces a handful of new readings per second, so polling
// faster than this just floods the local server and the exe for nothing.
const REFETCH_INTERVAL_ACTIVE_MS = 100;
const REFETCH_INTERVAL_IDLE_MS = 1000;

// Poll slower once the scale has read 0 for a while...
const IDLE_AFTER_MS = 10 * 1000;
// ...and show the inactive screen if it stays at 0.
const INACTIVE_AFTER_MS = 10 * 60 * 1000;

export const useWeight = () => {
	const history = useHistory();
	const setWeight = useWeightStore((state) => state.setWeight);

	const refetchInterval = useRef(REFETCH_INTERVAL_ACTIVE_MS);
	const zeroSince = useRef<number | null>(null);

	return useQuery<number>(
		'useWeight',
		() => wrapServiceWithCatch(ScaleService.retrieveWeight()),
		{
			refetchInterval: () => refetchInterval.current,
			refetchIntervalInBackground: true,
			// A failed read just keeps the last weight; the next poll tries again
			retry: false,
			notifyOnChangeProps: [],
			onSuccess: (newWeight) => {
				setWeight(newWeight);

				if (newWeight !== 0) {
					zeroSince.current = null;
					refetchInterval.current = REFETCH_INTERVAL_ACTIVE_MS;
					return;
				}

				const now = Date.now();
				if (zeroSince.current === null) {
					zeroSince.current = now;
				}

				const zeroForMs = now - zeroSince.current;
				if (zeroForMs >= IDLE_AFTER_MS) {
					refetchInterval.current = REFETCH_INTERVAL_IDLE_MS;
				}
				if (zeroForMs >= INACTIVE_AFTER_MS) {
					history.push({
						pathname: 'inactive',
						state: true,
					});
				}
			},
		},
	);
};

export const useConnect = () => {
	return useMutation<AxiosResponse<boolean>, AxiosErrorResponse, string>(
		(comPort) => ScaleService.connect(comPort),
	);
};

export const useTare = () =>
	useMutation<AxiosResponse<boolean>, AxiosErrorResponse>(() =>
		ScaleService.tare(),
	);

export const useZero = () =>
	useMutation<AxiosResponse<boolean>, AxiosErrorResponse>(() =>
		ScaleService.zero(),
	);

export const usePrintProduct = (
	options?: UseMutationOptions<
		AxiosResponse<boolean>,
		AxiosErrorResponse,
		CamelCasedProperties<PrintProduct>
	>,
) =>
	useMutation<
		AxiosResponse<boolean>,
		AxiosErrorResponse,
		CamelCasedProperties<PrintProduct>
	>(
		({ name, branchName, code, companyName, price, totalPrice, weight }) =>
			ScaleService.printProduct({
				branchName,
				code,
				companyName,
				name,
				price,
				totalPrice,
				weight,
			}),
		options,
	);

export const usePrintTransaction = () =>
	useMutation<
		AxiosResponse<boolean>,
		AxiosErrorResponse,
		CamelCasedProperties<PrintTransaction>
	>(({ branchName, companyName, totalPrice, transactionId }) =>
		ScaleService.printTransaction({
			branchName,
			companyName,
			totalPrice,
			transactionId,
		}),
	);

export const usePrintTotal = () =>
	useMutation<
		AxiosResponse<boolean>,
		AxiosErrorResponse,
		CamelCasedProperties<PrintTotal>
	>(({ branchName, companyName, totalPrice }) =>
		ScaleService.printTotal({
			branchName,
			companyName,
			totalPrice,
		}),
	);
