import { previewGateway } from '../server/previewGateway.js'

export default { fetch: (request) => previewGateway(request) }
