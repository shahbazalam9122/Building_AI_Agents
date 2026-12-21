import OpenAI from 'openai';
import readlineSync from 'readline-sync';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'YOUR_GEMINI API KEY';

const client = new OpenAI({
  apiKey: GEMINI_API_KEY,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
});

// 1. Local Tool Function
function getWeatherDetails(city = '') {
  const normalized = city.toLowerCase().trim();
  if (normalized === 'patiala') return '10° C';
  if (normalized === 'mohali') return '14° C';
  if (normalized === 'banglore' || normalized === 'bangalore') return '20° C';
  if (normalized === 'delhi') return '8° C';
  if (normalized === 'chandigarh') return '12° C';
  return "I don't have weather data for that city.";
}

const tools = {
  getWeatherDetails,
};

// 2. ReAct System Prompt
const SYSTEM_PROMPT = `
You are an AI Weather Assistant with START, PLAN, ACTION, OBSERVATION, and OUTPUT states.
Wait for the user prompt and first PLAN using available tools.
After planning, take the ACTION with appropriate tools and wait for OBSERVATION based on the action.
Once you get the OBSERVATION, return the AI response based on the START prompt and OBSERVATION.

Strictly follow the JSON output format as shown in the example below. Return only ONE JSON object per turn.

Available Tools:
- function getWeatherDetails(city: string): string
  getWeatherDetails is a function that accepts a city name as a string and returns the current temperature for that city.

Example:
START
{ "type": "user", "user": "What is the sum of weather of Patiala and Mohali?" }
{ "type": "plan", "plan": "I will call getWeatherDetails for Patiala" }
{ "type": "action", "function": "getWeatherDetails", "input": "patiala" }
{ "type": "observation", "observation": "10° C" }
{ "type": "plan", "plan": "I will call getWeatherDetails for Mohali" }
{ "type": "action", "function": "getWeatherDetails", "input": "mohali" }
{ "type": "observation", "observation": "14° C" }
{ "type": "output", "output": "The sum of weather of Patiala and Mohali is 24° C" }
`;

// 3. Persistent Chat History & Interactive Terminal Loop
const messages = [{ role: 'system', content: SYSTEM_PROMPT }];

async function startChat() {
  console.log('🌤️  Weather Agent Ready! Type "exit" to quit.\n');

  while (true) {
    const query = readlineSync.question('>> ');

    if (!query.trim()) continue;
    if (query.trim().toLowerCase() === 'exit') {
      console.log('Goodbye!');
      break;
    }

    messages.push({
      role: 'user',
      content: JSON.stringify({ type: 'user', user: query }),
    });

    while (true) {
      const response = await client.chat.completions.create({
        model: 'gemini-3.5-flash-lite',
        messages,
        response_format: { type: 'json_object' },
      });

      const result = response.choices[0].message.content;
      messages.push({ role: 'assistant', content: result });

      const call = JSON.parse(result);

      if (call.type === 'output') {
        console.log(`🤖: ${call.output}\n`);
        break;
      } else if (call.type === 'action') {
        const fn = tools[call.function];
        if (!fn) {
          throw new Error(`Unknown tool requested: ${call.function}`);
        }

        const observation = fn(call.input);
        console.log(`🔧 Tool Call: ${call.function}("${call.input}") -> ${observation}`);

        messages.push({
          role: 'user',
          content: JSON.stringify({ type: 'observation', observation }),
        });
      } else {
        console.log(`🧠 Plan: ${call.plan}`);
        messages.push({
          role: 'user',
          content: 'Continue to the next step.',
        });
      }
    }
  }
}

startChat();
