"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div className="stack"><h1>This page could not be opened</h1><p>Your saved work is not affected. If it happens again, check that the database is reachable: the cause is written in the server log.</p><div><button className="button" onClick={reset}>Try again</button></div></div>;
}
