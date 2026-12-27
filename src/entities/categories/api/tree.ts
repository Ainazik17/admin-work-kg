// Дерево «сферы → категории → профессии» и категории разовых работ и услуг
import { workBaseApi as api } from '#shared/api/workBaseApi'

export type Names = { nameRu?: string; nameKy?: string; nameEn?: string; isActive?: boolean; sphereId?: number }
export type ProfessionNode = { id: number; nameRu: string; nameKy: string; nameEn: string; isActive: boolean; used: number }
export type CategoryNode = ProfessionNode & { sphereId?: number | null; professions: ProfessionNode[] }
export type SphereNode = { id: number | null; nameRu: string; nameKy?: string | null; nameEn?: string | null; isActive: boolean; categories: CategoryNode[] }
export type ListingKind = 'GIG' | 'SERVICE'
export type ListingCategory = { id: number; kind: ListingKind; code: string; title: string; active: boolean; used: number }
/** Уровень дерева: от него зависит адрес запроса */
export type Level = 'sphere' | 'category' | 'profession'

const ROOT = '/api/admin/categories'
const URL: Record<Level, string> = { sphere: `${ROOT}/spheres`, category: ROOT, profession: `${ROOT}/subcategories` }

const treeApi = api.enhanceEndpoints({ addTagTypes: ['Categories'] }).injectEndpoints({
	endpoints: (build) => ({
		getCategoryTree: build.query<SphereNode[], void>({ query: () => ({ url: `${ROOT}/tree` }), providesTags: ['Categories'] }),
		saveNode: build.mutation<unknown, { level: Level; id?: number; body: Names & { categoryId?: number } }>({
			query: ({ level, id, body }) => ({ url: id ? `${URL[level]}/${id}` : URL[level], method: id ? 'PUT' : 'POST', body }),
			invalidatesTags: ['Categories'],
		}),
		deleteNode: build.mutation<unknown, { level: Level; id: number }>({
			query: ({ level, id }) => ({ url: `${URL[level]}/${id}`, method: 'DELETE' }),
			invalidatesTags: ['Categories'],
		}),
		getListingCategoriesAdmin: build.query<ListingCategory[], void>({
			query: () => ({ url: `/api/admin/listing-categories` }),
			providesTags: ['Categories'],
		}),
		saveListingCategory: build.mutation<ListingCategory, { id?: number; body: { kind?: ListingKind; title?: string; active?: boolean } }>({
			query: ({ id, body }) => ({ url: `/api/admin/listing-categories${id ? `/${id}` : ''}`, method: id ? 'PUT' : 'POST', body }),
			invalidatesTags: ['Categories'],
		}),
		deleteListingCategory: build.mutation<unknown, number>({
			query: (id) => ({ url: `/api/admin/listing-categories/${id}`, method: 'DELETE' }),
			invalidatesTags: ['Categories'],
		}),
	}),
})

export const {
	useGetCategoryTreeQuery,
	useSaveNodeMutation,
	useDeleteNodeMutation,
	useGetListingCategoriesAdminQuery,
	useSaveListingCategoryMutation,
	useDeleteListingCategoryMutation,
} = treeApi
