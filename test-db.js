const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseKey);

async function run() {
    const bookData = {
        title: "Test Book",
        author: "Author",
        publisher: "Pub",
        isbn: "978-986-123-456-9",
        image_url: null,
        description: null,
        publish_date: null,
        publish_place: null,
        language: null,
        edition: null,
        binding: null,
        rating: null,
        status: "draft",
        alt_titles: null,
        series_name: null,
        series_comment: null,
    };
    const { data, error } = await supabase.from('books').insert(bookData).select().single();
    console.log("Error:", error);
    if (data) {
        await supabase.from('books').delete().eq('id', data.id);
        console.log("Success");
    }
}
run();
