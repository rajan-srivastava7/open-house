import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "./schema";
import { Pool } from 'pg';
import { DATABASE_URL } from '../constants';

const pool = new Pool({connectionString: DATABASE_URL,});

export const db = drizzle(pool, { schema });
