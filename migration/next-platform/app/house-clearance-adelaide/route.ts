export function GET(request: Request): Response {
  const { search } = new URL(request.url);
  return new Response(null, {
    status: 301,
    headers: { Location: '/property-clearance-adelaide/' + search },
  });
}

export const HEAD = GET;
