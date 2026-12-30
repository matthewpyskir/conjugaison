import Link from "next/link";
export default function NotFound() {
  return <main className="stack"><h1>Not in the collection</h1><p>This page does not exist, or the entry has been removed.</p><p><Link href="/">Return to today</Link></p></main>;
}
