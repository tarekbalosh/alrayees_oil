import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main-content" className="st-notfound">
      <div className="container">
        <div className="st-empty">
          <h1>Product not found</h1>
          <p>The product you are looking for does not exist or is no longer available.</p>
          <Link href="/products" className="btn btn-primary">Back to the store</Link>
        </div>
      </div>
    </main>
  );
}
