import { NextRequest, NextResponse } from 'next/server'
import { getLocalInferenceId } from '@/lib/server-inference'

export const dynamic = 'force-dynamic'

export function GET(request: NextRequest) {
    return NextResponse.json(
        { instanceId: getLocalInferenceId(request) },
        { headers: { 'Cache-Control': 'no-store' } },
    )
}
