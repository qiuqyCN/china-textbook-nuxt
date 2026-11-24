import { getRouterParam } from 'h3'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id') || ''
  return serveBookFile(event, await getCatalogBook(id))
})
