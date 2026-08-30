const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
    const { data, error } = await supabase
        .from('users')
        .select(`
            id,
            username,
            user_book_lists(count)
        `)
        .eq('user_book_lists.is_public', true)
        .limit(2);
        
    console.log(JSON.stringify(data, null, 2));
    console.log("Error:", error);
}
run();
