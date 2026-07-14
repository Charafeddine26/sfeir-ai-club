import { config } from 'dotenv'
config({ path: '.env' })
process.env.DATABASE_URL ??= 'postgres://postgres:postgres@localhost:5433/clubarchive'
process.env.LLM_PROVIDER ??= 'replay'
