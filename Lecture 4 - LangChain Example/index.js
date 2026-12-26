import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { MessagesAnnotation, StateGraph } from '@langchain/langgraph';
import { ToolMessage } from '@langchain/core/messages';
import { config } from 'dotenv';

config();

const llm = new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model: 'gemini-3.5-flash-lite',
});

const multiply = tool(
    async ({ a, b }) => `${a * b}`,
    {
        name: 'multiply',
        description: 'Multiply two numbers together',
        schema: z.object({
            a: z.number().describe('first number'),
            b: z.number().describe('second number'),
        }),
    }
);

const add = tool(
    async ({ a, b }) => `${a + b}`,
    {
        name: 'add',
        description: 'Add two numbers together',
        schema: z.object({
            a: z.number().describe('first number'),
            b: z.number().describe('second number'),
        }),
    }
);

const divide = tool(
    async ({ a, b }) => {
        if (b === 0) return 'Error: division by zero';
        return `${a / b}`;
    },
    {
        name: 'divide',
        description: 'Divide two numbers together',
        schema: z.object({
            a: z.number().describe('first number'),
            b: z.number().describe('second number'),
        }),
    }
);

const tools = [add, multiply, divide];
const toolsByName = Object.fromEntries(tools.map((t) => [t.name, t]));
const llmWithTools = llm.bindTools(tools);

async function llmCall(state) {
    const result = await llmWithTools.invoke([
        {
            role: 'system',
            content: 'You are a helpful assistant tasked with performing arithmetic on a set of inputs.',
        },
        ...state.messages,
    ]);
    return {
        messages: [result],
    };
}

async function toolNode(state) {
    const results = [];
    const lastMessage = state.messages.at(-1);

    if (lastMessage?.tool_calls?.length) {
        for (const toolCall of lastMessage.tool_calls) {
            const selectedTool = toolsByName[toolCall.name];
            if (!selectedTool) {
                results.push(
                    new ToolMessage({
                        content: `Unknown tool: ${toolCall.name}`,
                        tool_call_id: toolCall.id,
                    })
                );
                continue;
            }
            const observation = await selectedTool.invoke(toolCall.args);
            results.push(
                new ToolMessage({
                    content: String(observation),
                    tool_call_id: toolCall.id,
                })
            );
        }
    }
    return { messages: results };
}

function shouldContinue(state) {
    const lastMessage = state.messages.at(-1);

    if (lastMessage?.tool_calls?.length) {
        return 'Action';
    }
    return '__end__';
}

const agentBuilder = new StateGraph(MessagesAnnotation)
    .addNode('llmCall', llmCall)
    .addNode('tools', toolNode)
    .addEdge('__start__', 'llmCall')
    .addConditionalEdges('llmCall', shouldContinue, {
        Action: 'tools',
        __end__: '__end__',
    })
    .addEdge('tools', 'llmCall')
    .compile();

const messages = [
    {
        role: 'user',
        content: 'Add 3 and 4 then multiply that by 10 and divide it by 2.',
    },
];

const result = await agentBuilder.invoke({ messages });
console.log(result.messages);