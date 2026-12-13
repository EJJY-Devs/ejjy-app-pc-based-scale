import { Spin, Tooltip } from 'antd';
import { cn } from 'utils';
import React, { ReactNode } from 'react';
import { NO_INDEX_SELECTED, ROW_HEIGHT } from '../../global/constants';
import { useSiteSettings } from 'ejjy-global';
import imgLogo from '../../assets/images/logo.png';

type Column = {
	name: string | ReactNode;
	width?: string;
	rightAligned?: boolean;
	tooltip?: string;
	loading?: boolean;
	alignment?: string;
};

type Props = {
	activeRow?: number;
	columns: Column[];
	data: any;
	loading?: boolean;
	onClick: (index: number) => void;
};

export const TableProducts = ({
	activeRow = NO_INDEX_SELECTED,
	columns,
	data,
	loading = false,
	onClick,
}: Props) => {
	// METHODS
	const getStyleAlignment = (alignment: string | undefined) =>
		({
			textAlign: alignment || 'left',
		}) as React.CSSProperties;

	const { data: siteSettings } = useSiteSettings();

	return (
		<Spin spinning={loading}>
			<div className="relative flex h-full max-h-[635px] min-h-[480px] w-full items-center justify-center overflow-y-auto rounded-lg border-2 border-solid border-gray">
				{!data.length && (
					<img
						alt="logo"
						className="z-1 absolute w-1/2 opacity-20"
						src={imgLogo}
					/>
				)}

				<table className="w-full self-start">
					<thead>
						<tr>
							{columns.map(
								({ name, width, alignment, tooltip = null }, index) => (
									<th
										key={`th-${index}`}
										className="sticky top-0 bg-background px-4 py-6 text-base font-bold text-dark"
										style={{ width, ...getStyleAlignment(alignment) }}
									>
										{tooltip ? <Tooltip title={tooltip}>{name}</Tooltip> : name}
									</th>
								),
							)}
						</tr>
					</thead>
					<tbody>
						{data?.map(
							(row: (React.ReactElement | string)[], rowIndex: number) => (
								<tr
									key={`tr-${rowIndex}`}
									className={cn(
										'cursor-pointer border-0 border-b border-solid border-gray',
										{ 'bg-[#20bf6b33]': activeRow === rowIndex },
									)}
									style={{ height: `${ROW_HEIGHT}px` }}
									onClick={() => onClick(rowIndex)}
								>
									{row.map(
										(item: React.ReactElement | string, colIndex: number) => (
											<td
												key={`td-${colIndex}`}
												className="px-4 py-2 text-base font-semibold text-darkGray"
												style={getStyleAlignment(
													columns?.[colIndex]?.alignment,
												)}
											>
												{item}
											</td>
										),
									)}
								</tr>
							),
						)}
					</tbody>
					{siteSettings && (
						<tfoot className="absolute bottom-0 left-0 right-0 flex w-full items-center justify-center">
							<div>
								<h1 className="mb-0 justify-center p-4 text-center text-2xl font-bold text-neutral-500">
									{siteSettings?.store_name}
								</h1>
							</div>
						</tfoot>
					)}
				</table>
			</div>
		</Spin>
	);
};
