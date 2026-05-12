import { PaginatedResult } from './pagination.dto';

export async function paginate<T>(
  model: any,
  queryArgs: any = {},
  options: { page?: number; limit?: number } = { page: 1, limit: 10 }
): Promise<PaginatedResult<T>> {
  const page = Number(options.page) || 1;
  const limit = Number(options.limit) || 10;
  const skip = (page - 1) * limit;

  const [total, data] = await Promise.all([
    model.count({ where: queryArgs.where }),
    model.findMany({
      ...queryArgs,
      take: limit,
      skip,
    }),
  ]);

  const lastPage = Math.ceil(total / limit);

  return {
    data,
    meta: {
      total,
      page,
      lastPage,
      limit,
      hasNextPage: page < lastPage,
      hasPrevPage: page > 1,
    },
  };
}
