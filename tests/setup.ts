import { config } from 'dotenv'
import { testDatabaseUrl } from './test-db-url'
config({ path: '.env' })
// Force the ISOLATED test database (set before @/db is imported by any test). Integration
// tests truncate tables — this keeps them off the app/seed database. See tests/test-db-url.ts.
process.env.DATABASE_URL = testDatabaseUrl()
// Tests are hermetic: force replay so a live .env (e.g. LLM_PROVIDER=raise for `npm run golden`)
// can't leak the suite onto the network. The live path is covered by scripts/golden.ts.
process.env.LLM_PROVIDER = 'replay'
