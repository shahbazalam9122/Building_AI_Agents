// import {db} from './db/index.js';
// import {todosTables} from './db/schema.js';
// import {ilike,eq} from 'drizzle-orm';
// import OpenAI from 'openai';

// import readlineSync from 'readline-sync';
// const GEMINI_API_KEY = process.env.GEMINI_API_KEY

// const client = new OpenAI({
//   apiKey: GEMINI_API_KEY,
//   baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
// });

// async function getAllTodos() {
//   const todos = await db.select().from(todosTables);
//   return todos;
// }

// async function createTodo(todo)
// {
//     const [result] = await db.insert(todosTables).values({ todo,

//      }).returning({
//       id: todosTables.id,
//      });
//      return result.id;
// }
// async function deleteTodoById(id)
// {
//   db.delete(todosTables).where(eq(todosTables.id,Number(id)));
// }
// async function searchTodo(search)
// {
//   const todos = await db.select().from(todosTables).where(ilike(todosTables.todo, search));
//   return todos;
// }

// const tools = {
//   getAllTodos: getAllTodos,
//   createTodo: createTodo,
//   deleteTodoById: deleteTodoById,
//   searchTodo: searchTodo,
// };

// const SYSTEM_PROMPT = `

// You are an AI To-Do List Assistant with START, PLAN, ACTION, Observation and Output State.
// Wait for the user propmt and first PLAN using available tools.
// After planning, Take the action with appropriate tools and wait for Observation based on Action.
// Once you get the observations, Return the AI response based on START propmt and observations

// You can manage tasks by adding, viewing, updating, and deleteing them.
// You must strictly follow the JSON output format.

// Todo DB Schema:
// id: Int and Primary Key
// todo: String
// created_at: Date Time
// updated_at: Date Time

// Available Tools:
// - getAllTodos(): Returns all the Todos from Database
// - createTodo(todo: string): Creates a new Todo in the DB and takes todo as a string and returns the ID of created todo
// - deleteTodoById(id: number): Deletes the todo by ID given in the DB
// - searchTodo(query: string): Searches for all todos matching the query string using iLIKE entities.

// Examples:
// START
// {"type": "user", "user": "Add a task for shopping groceries."}
// {"type": "plan", "plan": "I will try to get more context on what user needs to shop."}
// {"type": "output", "output": "Can you tell me what all items you want to shop for?"}
// {"type": "user", "user": "I want to shop for milk, kurkure, lays and choco."}
// {"type": "plan", "plan": "I will use createTodo to create a new Todo in DB."}
// {"type": "action", "function": "createTodo", "input": "Shopping for milk, kurkure, lays and choco."}
// {"type": "observation", "observation": "2"}
// {"type": "output", "output": "Your todo has been added successfully"}
// `;

// const messages = [
//   {
//     role: "system",
//     content: SYSTEM_PROMPT,
//   },
// ];

// while(true){
// const query = readlineSync.question(">> ");
// const userMessage = {
//   type: 'user',
//   user: query,
// };
// messages.push({role: "user", content: JSON.stringify(userMessage)});

// while(true){
//   const chat = await client.chat.completions.create({
//     model: "gemini-3.5-flash-lite",
//     messages: messages,
//     response_format: {type:'json_object'},
//   });
//   const result = chat.choices[0].message.content;
//   messages.push({role: "assistant", content: result});
//   const action = JSON.parse(result);
//   if(action.type=='output'){
//     console.log(`BOT -  :${action.output}`);
//     break;
//   } else if(action.type=='action'){
//     const fn = tools[action.function];
//     if(!fn) throw new Error('Invalid Tool Call');
//     const observation = await fn(action.input);
//     const observationMessage = { 
//       type: 'observation',
//       observation: observation,
//     };
//     messages.push({role: "developer", content: JSON.stringify(observationMessage)});
//   }
// }
// }



import { db } from './db/index.js';
import { todosTables } from './db/schema.js';
import { ilike, eq } from 'drizzle-orm';
import OpenAI from 'openai';
import readlineSync from 'readline-sync';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const client = new OpenAI({
  apiKey: GEMINI_API_KEY,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
});

async function getAllTodos() {
  const todos = await db.select().from(todosTables);
  return todos;
}

async function createTodo(todo) {
  const [result] = await db
    .insert(todosTables)
    .values({ todo })
    .returning({
      id: todosTables.id,
    });
  return result.id;
}

async function deleteTodoById(id) {
  await db.delete(todosTables).where(eq(todosTables.id, Number(id)));
  return `Todo with ID ${id} deleted successfully`;
}

async function searchTodo(search) {
  const todos = await db
    .select()
    .from(todosTables)
    .where(ilike(todosTables.todo, `%${search}%`));
  return todos;
}

const tools = {
  getAllTodos: getAllTodos,
  createTodo: createTodo,
  deleteTodoById: deleteTodoById,
  searchTodo: searchTodo,
};

const SYSTEM_PROMPT = `
You are an AI To-Do List Assistant with START, PLAN, ACTION, Observation and Output State.
Wait for the user prompt and first PLAN using available tools.
After planning, Take the action with appropriate tools and wait for Observation based on Action.
Once you get the observations, Return the AI response based on START prompt and observations.

You can manage tasks by adding, viewing, updating, and deleting them.
You must strictly follow the JSON output format.
CRITICAL RULE: Output ONLY ONE single valid JSON object per response. Never output multiple JSON objects or multiple lines in a single turn. Wait for the next turn after outputting "plan" or "action".

Todo DB Schema:
id: Int and Primary Key
todo: String
created_at: Date Time
updated_at: Date Time

Available Tools:
- getAllTodos(): Returns all the Todos from Database
- createTodo(todo: string): Creates a new Todo in the DB and takes todo as a string and returns the ID of created todo
- deleteTodoById(id: number): Deletes the todo by ID given in the DB
- searchTodo(query: string): Searches for all todos matching the query string using iLIKE entities.

Examples:
START
{"type": "user", "user": "Add a task for shopping groceries."}
{"type": "plan", "plan": "I will try to get more context on what user needs to shop."}
{"type": "output", "output": "Can you tell me what all items you want to shop for?"}
{"type": "user", "user": "I want to shop for milk, kurkure, lays and choco."}
{"type": "plan", "plan": "I will use createTodo to create a new Todo in DB."}
{"type": "action", "function": "createTodo", "input": "Shopping for milk, kurkure, lays and choco."}
{"type": "observation", "observation": "2"}
{"type": "output", "output": "Your todo has been added successfully"}
`;

const messages = [
  {
    role: 'system',
    content: SYSTEM_PROMPT,
  },
];

while (true) {
  const query = readlineSync.question('>> ');
  const userMessage = {
    type: 'user',
    user: query,
  };
  messages.push({ role: 'user', content: JSON.stringify(userMessage) });

  while (true) {
    const chat = await client.chat.completions.create({
      model: 'gemini-3.5-flash-lite',
      messages: messages,
      response_format: { type: 'json_object' },
    });

    const result = chat.choices[0].message.content;
    messages.push({ role: 'assistant', content: result });

    const lines = result.trim().split('\n').filter(Boolean);
    const action = JSON.parse(lines[lines.length - 1]);

    if (action.type === 'output') {
      console.log(`BOT -  :${action.output}`);
      break;
    } else if (action.type === 'plan') {
      messages.push({
        role: 'user',
        content: JSON.stringify({ type: 'continue', message: 'Proceed to action or output.' }),
      });
    } else if (action.type === 'action') {
      const fn = tools[action.function];
      if (!fn) throw new Error(`Invalid Tool Call: ${action.function}`);
      const observation = await fn(action.input);
      const observationMessage = {
        type: 'observation',
        observation: observation,
      };
      messages.push({ role: 'user', content: JSON.stringify(observationMessage) });
    }
  }
}


/*

maahi@Mds-MacBook-Air Lecture 2 - TO DO Application % node index.js
>> Hi
BOT -  :Hello! How can I help you manage your to-do list today?
>> I want to record a youtube video today
BOT -  :Your task to record a YouTube video has been successfully added to your to-do list.
>> Great, can you also remind me that I need to debug my code for AI Agent
BOT -  :I have successfully added the task to debug your code for the AI Agent to your to-do list.
>> What all things I need to do today
BOT -  :Here are the things you need to do today:
1. Record a youtube video
2. Debug code for AI Agent
>> Okay
BOT -  :Let me know if you need help with anything else!
>> Okay, I have already done debugging
BOT -  :Awesome! I have removed the debugging task from your to-do list.
>> Okay my bad can you add that back again
BOT -  :I have added the debugging task back to your to-do list.
>> cool
BOT -  :Glad I could help! Let me know if you need anything else.
>> Can you remind me I have to go shopping.
BOT -  :I have added "Go shopping" to your to-do list.
>> I planned to visit my home on 27 dec.
BOT -  :I have added "Visit home on 27 dec" to your to-do list.
>> is there any todo related to video
BOT -  :Yes, I found this todo related to video: "Record a youtube video".
>> Did I plan for shopping ?
BOT -  :Yes, you have "Go shopping" on your to-do list.
>> Is there any todo related to phone
BOT -  :Yes, you have the todo: "Buy a smart phone" on your list.
>> 

*/

