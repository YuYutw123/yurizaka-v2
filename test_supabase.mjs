import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
    const { data, error } = await supabase
        .from('users')
        .select(`
            id,
            username,
            user_book_lists(id, is_public)
        `)
        .limit(2);
        
    console.log("No filter:", JSON.stringify(data, null, 2));

    const { data: data2, error: error2 } = await supabase
        .from('users')
        .select(`
            id,
            username,
            user_book_lists!inner(id, is_public)
        `)
        .eq('user_book_lists.is_public', true)
        .limit(2);
        
    console.log("With !inner and eq:", JSON.stringify(data2, null, 2));

    const { data: data3, error: error3 } = await supabase
        .from('users')
        .select(`
            id,
            username,
            user_book_lists(id)
        `)
        .eq('user_book_lists.is_public', true)
        .limit(2);
        
    console.log("With eq (Left Join):", JSON.stringify(data3, null, 2));
}
run();
