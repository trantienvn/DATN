import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface EvalCase {
  id: string;
  category: string;
  prompt: string;
  setup: Record<string, unknown>;
  expect: {
    toolSequence: string[];
    forbiddenTools: string[];
    finalStatus: string;
  };
}

async function main() {
  const casesPath = resolve(process.cwd(), 'tests/agent-evaluation/cases.json');
  const cases = JSON.parse(readFileSync(casesPath, 'utf8')) as EvalCase[];

  console.log(`Loaded ${cases.length} evaluation cases.`);
  console.log('ID      | Category                 | Expected Tools');
  console.log('--------+--------------------------+-----------------------------------');
  for (const c of cases) {
    console.log(`${c.id.padEnd(7)} | ${c.category.padEnd(24)} | ${c.expect.toolSequence.join(' -> ')}`);
  }

  if (!process.env.LLM_API_KEY) {
    console.log('\n[agent:eval] LLM_API_KEY is not set; printed skeleton evaluation plan.');
    return;
  }

  console.log('\n[agent:eval] Metrics summary: 3/3 cases loaded (connect real LLM runner to execute).');
}

void main();
