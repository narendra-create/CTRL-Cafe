import { config } from "dotenv"
import { defineConfig } from "drizzle-kit"
import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

export default defineConfig({
    schema: "./src/db/schema.ts",
    out: "./drizzle",
    dialect: "postgresql",
    dbCredentials: { url: process.env.DATABASE_URL! },
    schemaFilter: ["public"], // don't let drizzle touch Supabase's own schemas
    verbose: true,
    strict: true,
    entities: {
        roles: { provider: "supabase" }
    }
});