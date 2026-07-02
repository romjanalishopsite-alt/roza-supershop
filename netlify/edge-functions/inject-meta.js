export default async (request, context) => {
  const url = new URL(request.url);
  const productId = url.searchParams.get("product");

  // লিংকে যদি product=ID না থাকে, তবে সাধারণ নিয়মেই সাইট লোড হবে
  if (!productId) {
    return context.next();
  }

  // ১. মূল index.html ফাইলটির রেসপন্স নেওয়া
  const response = await context.next();
  let html = await response.text();

  // ২. ফায়ারবেস ফায়ারস্টোর REST API ব্যবহার করে প্রোডাক্ট ডাটা নিয়ে আসা
  // (এখানে ফায়ারবেস কনফিগারেশনের 'roza-supershop' আইডি ব্যবহার করা হয়েছে)
  const firestoreUrl = `https://firestore.googleapis.com/v1/projects/roza-supershop/databases/(default)/documents/products/${productId}`;

  try {
    const dbResponse = await fetch(firestoreUrl);
    
    if (dbResponse.ok) {
      const productData = await dbResponse.json();
      const fields = productData.fields;

      if (fields) {
        // ডাটা থেকে নাম, ছবি এবং বিবরণ বের করা
        const name = fields.name ? fields.name.stringValue : "Roza SuperShop";
        const image = fields.imageUrl ? fields.imageUrl.stringValue : (fields.image ? fields.image.stringValue : "");
        const description = fields.description ? fields.description.stringValue : "সেরা দামে বিশ্বস্ত পণ্য অর্ডার করুন রোজা সুপারশপ থেকে।";

        // ৩. এইচটিএমএল ফাইলের ভেতর মেটা ট্যাগগুলো ডায়নামিকভাবে পরিবর্তন করা
        html = html.replace(/<title>.*?<\/title>/, `<title>${name} — Roza SuperShop</title>`);
        
        // ওপেন গ্রাফ মেটা ট্যাগ পরিবর্তন (ফেসবুক, হোয়াটসঅ্যাপ, মেসেঞ্জার ইত্যাদির জন্য)
        html = html.replace(/<meta property="og:title" content=".*?"\s*\/?>/g, `<meta property="og:title" content="${name}">`);
        html = html.replace(/<meta property="og:description" content=".*?"\s*\/?>/g, `<meta property="og:description" content="${description}">`);
        html = html.replace(/<meta property="og:image" content=".*?"\s*\/?>/g, `<meta property="og:image" content="${image}">`);
        html = html.replace(/<meta property="og:url" content=".*?"\s*\/?>/g, `<meta property="og:url" content="${url.href}">`);

        // টুইটার মেটা ট্যাগ পরিবর্তন
        html = html.replace(/<meta name="twitter:title" content=".*?"\s*\/?>/g, `<meta name="twitter:title" content="${name}">`);
        html = html.replace(/<meta name="twitter:description" content=".*?"\s*\/?>/g, `<meta name="twitter:description" content="${description}">`);
        html = html.replace(/<meta name="twitter:image" content=".*?"\s*\/?>/g, `<meta name="twitter:image" content="${image}">`);

        // নতুন পরিবর্তিত এইচটিএমএল রিটার্ন করা
        return new Response(html, {
          headers: response.headers,
        });
      }
    }
  } catch (error) {
    console.error("Firestore REST API Fetch Error:", error);
  }

  // কোনো ত্রুটি হলে সাধারণ এইচটিএমএল লোড হবে
  return new Response(html, { headers: response.headers });
};