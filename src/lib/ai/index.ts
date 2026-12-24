import { GEMINI_MODEL } from '../defaults';
import { buildReplyPrompt, parseReplyResult, REPLY_SCHEMA } from '../prompt';
import type { ReplyRequest, ReplyResult, Settings } from '../types';
import { builtInAvailability, builtInProvider, builtInUnavailableReason } from './builtin';
import { geminiProvider } from './gemini';
import { AIUnavailableError, type AIProvider } from './types';

export { AIUnavailableError };

export async function chooseProvider(
  settings: Settings,
  onDownloadProgress?: (fraction: number) => void,
): Promise<AIProvider> {
  const gemini = () => geminiProvider(settings.geminiKey, GEMINI_MODEL);
  const builtIn = () => builtInProvider(settings.sellerLanguage, onDownloadProgress);
  if (settings.provider === 'gemini') return gemini();
  if (settings.provider === 'builtin') return builtIn();
  // Auto: a key the seller added wins (better multilingual quality); else on-device AI.
  if (settings.geminiKey) return gemini();
  if ((await builtInAvailability(settings.sellerLanguage)) !== 'unavailable') return builtIn();
  throw new AIUnavailableError(
    `${builtInUnavailableReason(settings.sellerLanguage)} Add a free Google AI key in Settings to start.`,
  );
}

export async function generateReply(provider: AIProvider, req: ReplyRequest): Promise<ReplyResult> {
  const { system, user } = buildReplyPrompt(req);
  const raw = await provider.generate({ system, user, schema: REPLY_SCHEMA });
  return parseReplyResult(raw);
}
