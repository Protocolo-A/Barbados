import { NextResponse } from 'next/server';
export function json(data, status = 200) { return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } }); }
export function error(message, status = 400) { return json({ error: message }, status); }
export function getClientIp(request) { return (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || request.headers.get('x-real-ip') || null; }
export function sameOrigin(request) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!host) return false;
  const allowedHosts = new Set([host]);
  const envUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) {
    try { allowedHosts.add(new URL(envUrl).host); } catch {}
  }
  const source = request.headers.get('origin') || request.headers.get('referer');
  if (source) {
    try { return allowedHosts.has(new URL(source).host); } catch { return false; }
  }
  const fetchSite = request.headers.get('sec-fetch-site');
  return fetchSite === 'same-origin' || fetchSite === 'none';
}