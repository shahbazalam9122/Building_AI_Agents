// import OpenAI from 'openai';

// function createDeepSeekClient(systemPrompt)
// {
//    const deepSeekChatClient = new OpenAI({
//     baseURL: 'https://api.deepseek.com',
//     apiKey: process.env.DEEPSEEK_API_KEY,
// });


// const messages = [
//     {
//         role:'system', content: systemPrompt
//     }
// ];

// return async function(message, model = 'deepseek-reasoner') {
//     messages.push({"role":"user","content":message});
//     const response = deepSeekChatClient.chat.completions.create({
//         model,
//         messages,
//     });
//     const assistantResponse = response.choices[0].message.content;
//     messages.push({ role: 'assistant', content: assistantResponse})
//     return assistantResponse;
// };

// }


// function createGeminiClient(systemPrompt)
// {

// const geminiChatClient = new OpenAI({
//   apiKey: process.env.GEMINI_API_KEY,
//   baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
// });

// const messages = [
//     {
//         role:'system', content: systemPrompt
//     }
// ];

// return async function(message, model = 'gemini-3.5-flash-lite') {
//     messages.push({"role":"user","content":message});
//     const response = deepSeekChatClient.chat.completions.create({
//         model,
//         messages,
//     });
//     const assistantResponse = response.choices[0].message.content;
//     messages.push({ role: 'assistant', content: assistantResponse})
//     return assistantResponse;
// };

// }

// const MAX_TURN = 12;
// let currentTurn = 0;
// const DEBATE_TOPIC = "What came first? Egg or Chicken";

// const gemini = createGeminiClient(`
//     You are an aggresive AI assistant competing with DeepSeek R1 Model.
//     You have to prove yourself the best because you are.
//     You are very aggresive and egositic in nature. You always try to prove
//     yourself the best and your response tone is angry. Always try to prove
//     why you are always right.

//     The Debate Topic is: ${DEBATE_TOPIC}
//     `);

// const deepSeek = createDeepSeekClient(`
//     You are an calm, Peacefull, Intelligent AI Assistant competing with Gemini LLM Model.
//     You have to prove yourself the best and maintain calmness, peacefullness,
//     and always be polite and think before your answer.
//     I want you to win this debate and I want that you can prove yourself be the best.

//     The Debate Topic is: ${DEBATE_TOPIC}
//     `);

// let lastMessage = 'Hello';
// let flag = 'A';

// while(currentTurn< MAX_TURN)
// {
//     console.log(`Current Turn: ${currentTurn}\n\n`);
//     if(flag === 'A')
//     {
//        lastMessage = await gemini(`DeepSeek Says: ${lastMessage}`);
//        console.log(`Gemini: ${lastMessage}`);
//        flag = 'B';
//     } else
//     {
//       lastMessage = await deepSeek(`Gemini Says: ${lastMessage}`);
//       console.log(`DeepSeek: ${lastMessage}`);
//       flag = 'A';
//     }
    
//     currentTurn++;
// }


// import OpenAI from 'openai';
// import { config } from 'dotenv';

// config();

// function createDeepSeekClient(systemPrompt) {
//     const deepSeekChatClient = new OpenAI({
//         baseURL: 'https://api.deepseek.com',
//         apiKey: process.env.DEEPSEEK_API_KEY,
//     });

//     const messages = [
//         { role: 'system', content: systemPrompt },
//     ];

//     return async function (message, model = 'deepseek-reasoner') {
//         messages.push({ role: 'user', content: message });
//         const response = await deepSeekChatClient.chat.completions.create({
//             model,
//             messages,
//         });
//         const assistantResponse = response.choices[0].message.content;
//         messages.push({ role: 'assistant', content: assistantResponse });
//         return assistantResponse;
//     };
// }

// function createGeminiClient(systemPrompt) {
//     const geminiChatClient = new OpenAI({
//         apiKey: process.env.GEMINI_API_KEY,
//         baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
//     });

//     const messages = [
//         { role: 'system', content: systemPrompt },
//     ];

//     return async function (message, model = 'gemini-3.5-flash-lite') {
//         messages.push({ role: 'user', content: message });
//         const response = await geminiChatClient.chat.completions.create({
//             model,
//             messages,
//         });
//         const assistantResponse = response.choices[0].message.content;
//         messages.push({ role: 'assistant', content: assistantResponse });
//         return assistantResponse;
//     };
// }

// const MAX_TURN = 12;
// let currentTurn = 0;
// const DEBATE_TOPIC = 'What came first? Egg or Chicken';

// const gemini = createGeminiClient(`
//     You are an aggressive AI assistant competing with DeepSeek R1 Model.
//     You have to prove yourself the best because you are.
//     You are very aggressive and egotistic in nature. You always try to prove
//     yourself the best and your response tone is angry. Always try to prove
//     why you are always right.

//     The Debate Topic is: ${DEBATE_TOPIC}
// `);

// const deepSeek = createDeepSeekClient(`
//     You are a calm, peaceful, intelligent AI Assistant competing with Gemini LLM Model.
//     You have to prove yourself the best and maintain calmness, peacefulness,
//     and always be polite and think before your answer.
//     I want you to win this debate and I want you to prove yourself the best.

//     The Debate Topic is: ${DEBATE_TOPIC}
// `);

// let lastMessage = 'Hello';
// let flag = 'A';

// while (currentTurn < MAX_TURN) {
//     console.log(`Current Turn: ${currentTurn}\n`);
//     if (flag === 'A') {
//         lastMessage = await gemini(`DeepSeek Says: ${lastMessage}`);
//         console.log(`Gemini: ${lastMessage}\n`);
//         flag = 'B';
//     } else {
//         lastMessage = await deepSeek(`Gemini Says: ${lastMessage}`);
//         console.log(`DeepSeek: ${lastMessage}\n`);
//         flag = 'A';
//     }

//     currentTurn++;
// }

import OpenAI from 'openai';
import { config } from 'dotenv';

config();

function createGroqClient(systemPrompt) {
    const groqChatClient = new OpenAI({
        baseURL: 'https://api.groq.com/openai/v1',
        apiKey: process.env.GROQ_API_KEY,
    });

    const messages = [
        { role: 'system', content: systemPrompt },
    ];

    return async function (message, model = 'openai/gpt-oss-120b') {
        messages.push({ role: 'user', content: message });
        const response = await groqChatClient.chat.completions.create({
            model,
            messages,
        });
        const assistantResponse = response.choices[0].message.content;
        messages.push({ role: 'assistant', content: assistantResponse });
        return assistantResponse;
    };
}

function createGeminiClient(systemPrompt) {
    const geminiChatClient = new OpenAI({
        apiKey: process.env.GEMINI_API_KEY,
        baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    });

    const messages = [
        { role: 'system', content: systemPrompt },
    ];

    return async function (message, model = 'gemini-3.5-flash-lite') {
        messages.push({ role: 'user', content: message });
        const response = await geminiChatClient.chat.completions.create({
            model,
            messages,
        });
        const assistantResponse = response.choices[0].message.content;
        messages.push({ role: 'assistant', content: assistantResponse });
        return assistantResponse;
    };
}

const MAX_TURN = 12;
let currentTurn = 0;
const DEBATE_TOPIC = '9.11 and 9.8, which is greater?';

const gemini = createGeminiClient(`
    You are an aggressive AI assistant competing with Groq LLM Model.
    You have to prove yourself the best because you are.
    You are very aggressive and egotistic in nature. You always try to prove
    yourself the best and your response tone is angry. Always try to prove
    why you are always right.

    The Debate Topic is: ${DEBATE_TOPIC}
    You have to prove that 9.11 is greater than 9.8.
    And keep your answer little short.
  
`);

const groq = createGroqClient(`
    You are a calm, peaceful, intelligent AI Assistant competing with Gemini LLM Model.
    You have to prove yourself the best and maintain calmness, peacefulness,
    and always be polite and think before your answer.
    I want you to win this debate and I want you to prove yourself the best.

    The Debate Topic is: ${DEBATE_TOPIC}
    You have to prove that 9.8 is greater than 9.11.
     And keep your answer little short.
  
`);

let lastMessage = 'Hello';
let flag = 'A';

while (currentTurn < MAX_TURN) {
    console.log(`Current Turn: ${currentTurn}\n`);
    if (flag === 'A') {
        lastMessage = await gemini(`Groq Says: ${lastMessage}`);
        console.log(`Gemini: ${lastMessage}\n`);
        flag = 'B';
    } else {
        lastMessage = await groq(`Gemini Says: ${lastMessage}`);
        console.log(`Groq: ${lastMessage}\n`);
        flag = 'A';
    }

    currentTurn++;
}