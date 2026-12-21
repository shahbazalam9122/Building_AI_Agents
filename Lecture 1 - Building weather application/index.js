import OpenAI from 'openai';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'YOUR_GEMINI API KEY';

const client = new OpenAI({
  apiKey: GEMINI_API_KEY,
  baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
});

// Tools  - Function to get weather details for a given city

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

// User prompt without calling the getWeatherDetails function directly. 

/*
const user = "Hey what is the temperature in Patiala?";

client.chat.completions.create({
    model: 'gemini-3.5-flash-lite',
    messages:[{role:'user',content:user}],
})
.then((e) => {
    console.log(e.choices[0].message.content);
});

*/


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

/*

const SYSTEM_PROMPT = `
You are an AI assistant with START, PLAN, ACTION, Observation and Output State.
Wait for the user prompt and first PLAN using available tools.
After planning, Take the action with appropriate tool and wait for observation bases on Action.
Once you get the observation, Return the AI respose based on START prompt and observation.

Available Tools:
1. getWeatherDetails(city) - This function takes a city name as input and returns the current temperature in that city.

Example:
START: Hey what is the temperature in Patiala?
PLAN: I will use the getWeatherDetails function to get the temperature in Patiala.
ACTION: getWeatherDetails('Patiala')
Observation: 10° C
Output: The temperature in Patiala is 10° C.
`

*/

// 3. Agent Loop
async function runAgent(query) {
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: JSON.stringify({ type: 'user', user: query }) },
  ];


  while (true) {
    const response = await client.chat.completions.create({
      model: 'gemini-3.5-flash-lite',
      messages,
      response_format: { type: 'json_object' },
    });

const userPrompt = "Hey what is the temperature in Delhi?";

/*
client.chat.completions.create({
    model: 'gemini-3.5-flash-lite',
    messages:[
        {role:'system',content:SYSTEM_PROMPT},
        {role:'user',content:userPrompt}
    ],
})
.then((e) => {
    console.log(e.choices[0].message.content);
});

*/


const result = response.choices[0].message.content;
    messages.push({ role: 'assistant', content: result });

    const call = JSON.parse(result);

    if (call.type === 'output') {
      console.log(`🤖: ${call.output}`);
      break;
    } else if (call.type === 'action') {
      const fn = tools[call.function];
      if (!fn) {
        throw new Error(`Unknown tool requested: ${call.function}`);
      }

      const observation = fn(call.input);
      const observationMessage = {
        type: 'observation',
        observation,
      };

      console.log(`🔧 Tool Call: ${call.function}("${call.input}") -> ${observation}`);
      messages.push({
        role: 'user',
        content: JSON.stringify(observationMessage),
      });
    }
  }
}

runAgent("Hey what is the temperature in Patiala and Mohali?").catch(console.error);
