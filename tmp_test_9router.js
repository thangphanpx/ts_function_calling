const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

(async () => {
  const url = process.env.NINE_ROUTER_URL + '/chat/completions';
  const key = process.env.NINE_ROUTER_KEY;
  const model = process.env.GEMINI_MODEL;

  console.log(`Testing 9Router: ${url}`);
  console.log(`Model: ${model}`);

  try {
    const res = await axios.post(url, {
      model: model,
      messages: [{ role: 'user', content: 'hello' }],
      stream: false
    }, {
      headers: { 'Authorization': `Bearer ${key}` }
    });
    console.log('Response status:', res.status);
    console.log('Response body:', JSON.stringify(res.data, null, 2));
  } catch (e) {
    if (e.response) {
       console.error('Error status:', e.response.status);
       console.error('Error body:', JSON.stringify(e.response.data, null, 2));
    } else {
       console.error('Error message:', e.message);
    }
  }
})();
