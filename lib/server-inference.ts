import 'server-only'

import type { NextRequest } from 'next/server'
import { getDefaultModelForProvider } from '@/lib/inference-catalog'

export const BACKEND_URL = process.env.VERDICT_BACKEND_URL || process.env.STOCKX_BACKEND_URL || 'http://localhost:8000'

const LOOPBACK_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i

function localInference(request: NextRequest) {
    const apiKey = process.env.STOCKX_LOCAL_GROQ_API_KEY
    const instanceId = process.env.STOCKX_LOCAL_INSTANCE_ID
    const host = request.headers.get('host')
    const forwardedHost = request.headers.get('x-forwarded-host')
    const origin = request.headers.get('origin')

    if (!apiKey || !instanceId || !host || !LOOPBACK_HOST.test(host)) return null
    if (forwardedHost && forwardedHost !== host) return null
    if (origin && origin !== `http://${host}`) return null
    if (!BACKEND_URL.startsWith('http://') || !LOOPBACK_HOST.test(BACKEND_URL.slice(7))) return null

    return { apiKey, instanceId, providerType: 'groq', modelName: getDefaultModelForProvider('groq') }
}

export function getLocalInferenceId(request: NextRequest): string | null {
    return localInference(request)?.instanceId ?? null
}

export function getRequestInference(
    request: NextRequest,
    body: { apiKey?: unknown; providerType?: unknown; modelName?: unknown },
) {
    const local = localInference(request)
    if (local) return local

    const { apiKey, providerType, modelName } = body
    if (typeof apiKey !== 'string' || !apiKey || typeof providerType !== 'string' || !providerType
        || typeof modelName !== 'string' || !modelName) {
        return null
    }
    return { apiKey, providerType, modelName }
}
