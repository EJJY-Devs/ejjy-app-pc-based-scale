import { PlusOutlined } from '@ant-design/icons';
import { Divider, Spin, Table, Tabs } from 'antd';
import { ColumnsType } from 'antd/lib/table/interface';
import {
	LamasAmountModal,
	ScaleButton,
	WeightScaleCodeModal,
	PriceAmountModal,
} from 'components';
import { ButtonIcon, ControlledInput, Label } from 'components/elements';
import {
	BranchProduct,
	convertIntoArray,
	formatDateTime,
	RequestErrors,
	useProductCategories,
	useSiteSettings,
} from 'ejjy-global';
import React, { useEffect, useMemo, useState } from 'react';
import { useCurrentTransactionStore, useWeightStore } from 'stores';
import { formatWeight } from 'utils/function';

const columns: ColumnsType = [
	{
		title: 'Description',
		dataIndex: 'description',
	},
	{
		title: 'Scale Code',
		dataIndex: 'scaleCode',
		align: 'center',
	},
	{
		title: 'Action',
		dataIndex: 'action',
		align: 'center',
	},
];

type Props = {
	branchProducts: BranchProduct[];
	onSelectProduct: (product: BranchProduct) => void;
};

export const WeightProductSelection = ({
	branchProducts,
	onSelectProduct,
}: Props) => {
	// STATES
	const [scaleCodeModalVisible, setScaleCodeModalVisible] = useState(false);
	const [lamasAmountModalVisible, setLamasAmountModalVisible] = useState(false);
	const [priceAmountModalVisible, setPriceAmountModalVisible] = useState(false);
	const [dataSource, setDataSource] = useState([]);

	// CUSTOM HOOKS
	const { weight } = useWeightStore();
	const { transactionProducts } = useCurrentTransactionStore();
	const { data: siteSettings } = useSiteSettings();
	const {
		data: productCategoriesData,
		isFetching: isFetchingProductCategories,
		error: productCategoriesError,
	} = useProductCategories({
		options: { refetchOnMount: false },
	});

	// METHODS
	useEffect(() => {
		if (productCategoriesData?.list) {
			const addedProductIds = transactionProducts.map(({ id }) => id);
			const availableProducts = branchProducts.filter(
				({ product }) => !addedProductIds.includes(product.id),
			);

			setDataSource(
				[...productCategoriesData.list]
					.sort((a, b) => a.priority_level - b.priority_level) // Ascending by priority_level
					.map((productCategory) => ({
						id: productCategory.id,
						title: productCategory.name,
						dataSource: getProductsByCategory(
							availableProducts,
							productCategory.name,
						),
					}))
					.filter(({ dataSource: data }) => data.length > 0),
			);
		}
	}, [branchProducts, transactionProducts, productCategoriesData?.list]);

	const getProductsByCategory = (
		availableBranchProducts: BranchProduct[],
		category: string,
	) =>
		availableBranchProducts
			.filter(
				({ product }) =>
					product?.product_category === category && product?.scale_code,
			)
			.sort(
				(a, b) => Number(a.product.scale_code) - Number(b.product.scale_code),
			)
			.map((branchProduct) => {
				const {
					product,
					price_markdown,
					markdown_price_per_piece1,
					markdown_price_per_piece2,
					price_per_piece,
				} = branchProduct;

				return {
					id: branchProduct.id,
					description: product.name,
					scaleCode: product.scale_code,
					action: (
						<div className="flex items-center justify-center">
							<ButtonIcon
								icon={<PlusOutlined className="text-lg !text-green-400" />}
								tooltip="Add"
								onClick={() => {
									onSelectProduct({
										...branchProduct,
										markdown_price_per_piece1,
										markdown_price_per_piece2,
										price_per_piece,
										price_markdown,
									});
								}}
							/>
						</div>
					),
				};
			});

	// The product tables don't depend on the weight, so keep them out of the
	// re-render that happens every time the weight changes.
	const productTabs = useMemo(
		() => (
			<Tabs className="flex-1" type="card">
				{dataSource.map((data) => (
					<Tabs.TabPane key={data.id} tab={data.title}>
						<Table
							columns={columns}
							dataSource={data.dataSource}
							pagination={false}
							rowKey="id"
							scroll={{ y: 285 }}
						/>
					</Tabs.TabPane>
				))}
			</Tabs>
		),
		[dataSource],
	);

	return (
		<Spin
			spinning={isFetchingProductCategories}
			tip="Fetching product categories..."
		>
			<RequestErrors errors={convertIntoArray(productCategoriesError)} />
			<div className="flex h-full flex-1 flex-col">
				<Label id="weight" label="Weight" spacing />
				<ControlledInput
					className="mb-4 text-[2.5rem] font-bold text-dark"
					value={formatWeight(weight)}
					disabled
					onChange={() => null}
				/>

				{siteSettings?.datetime_last_updated_products && (
					<p className="mb-4 text-center text-sm text-secondary">
						Product last updated:{' '}
						<b>{formatDateTime(siteSettings.datetime_last_updated_products)}</b>
					</p>
				)}

				{productTabs}

				<Divider />

				<div className="grid grid-cols-12 gap-x-4">
					<ScaleButton
						className="col-span-4 h-button"
						disabled={weight === 0}
						title="Input Scale Code"
						onClick={() => setScaleCodeModalVisible(true)}
					/>
					<ScaleButton
						className="col-span-4 h-button"
						disabled={weight === 0}
						title="Input Price"
						onClick={() => setPriceAmountModalVisible(true)}
					/>

					<ScaleButton
						className="col-span-4 h-button"
						title="Input Amount"
						onClick={() => setLamasAmountModalVisible(true)}
					/>
				</div>
			</div>

			{scaleCodeModalVisible && (
				<WeightScaleCodeModal
					onClose={() => setScaleCodeModalVisible(false)}
					onSelectProduct={onSelectProduct}
				/>
			)}

			<LamasAmountModal
				visible={lamasAmountModalVisible}
				onClose={() => setLamasAmountModalVisible(false)}
			/>

			<PriceAmountModal
				visible={priceAmountModalVisible}
				onClose={() => setPriceAmountModalVisible(false)}
			/>
		</Spin>
	);
};
