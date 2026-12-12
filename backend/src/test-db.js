import "dotenv/config";
import { supabaseAdmin } from "./config/supabase.js";

async function testDatabase() {
const { data, error } = await supabaseAdmin
    .from("reports")
    .select("id")
    .limit(1);

if (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
}

console.log("Supabase database connected successfully!");
console.log("Reports table is accessible.");
console.log("Sample rows:", data.length);
}

testDatabase();