// Starts the built MCP server over stdio, lists tools, and calls check_ai_crawlers.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const transport = new StdioClientTransport({ command: 'node', args: [new URL('../dist/index.js', import.meta.url).pathname] });
const client = new Client({ name: 'smoke', version: '0.0.0' });
await client.connect(transport);
const { tools } = await client.listTools();
console.log('tools:', tools.map((t) => t.name).join(', '));
if (process.argv[2]) {
  const r = await client.callTool({ name: 'check_ai_crawlers', arguments: { url: process.argv[2] } });
  console.log(r.content[0].text.slice(0, 900));
}
await client.close();
