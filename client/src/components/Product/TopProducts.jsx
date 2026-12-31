import { useEffect, useRef, useState } from 'react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { apiService } from '../../service/api';
import ProductCard from './ProductCard';

export default function TopProducts() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [edges, setEdges] = useState({ left: true, right: false });
  const rowRef = useRef(null);

  useEffect(() => {
    let current = true;
    setStatus('loading');
    apiService.getProducts({ limit: 24, sort: 'desc', order_column: 'buyer_count' })
      .then((response) => {
        if (!current) return;
        setProducts(response.data || []);
        setStatus('ready');
      })
      .catch(() => {
        if (current) setStatus('error');
      });
    return () => { current = false; };
  }, [attempt]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const update = () => setEdges({
      left: row.scrollLeft <= 1,
      right: row.scrollLeft + row.clientWidth >= row.scrollWidth - 1,
    });
    update();
    row.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => {
      row.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [status, products]);

  const scroll = (direction) => {
    const row = rowRef.current;
    if (!row) return;
    const card = row.firstElementChild;
    const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    row.scrollBy({ left: direction * ((card?.getBoundingClientRect().width || row.clientWidth) + gap), behavior: 'smooth' });
  };

  return (
    <section className="pb-5" aria-labelledby="top-products-title">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 id="top-products-title" className="text-xl md:text-2xl font-bold text-gray-800">Top Products</h2>
        {status === 'ready' && products.length > 0 && (
          <div className="flex gap-2">
            <button type="button" aria-label="Previous top products" disabled={edges.left}
              onClick={() => scroll(-1)}
              className="rounded-full border border-orange-300 p-2 text-orange-600 hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed">
              <FaChevronLeft />
            </button>
            <button type="button" aria-label="Next top products" disabled={edges.right}
              onClick={() => scroll(1)}
              className="rounded-full border border-orange-300 p-2 text-orange-600 hover:bg-orange-50 disabled:opacity-40 disabled:cursor-not-allowed">
              <FaChevronRight />
            </button>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-500 mb-3">Demo rankings include simulated purchases.</p>
      {status === 'loading' && <p className="text-gray-500">Loading top products...</p>}
      {status === 'error' && (
        <div className="text-gray-600">
          Could not load top products.{' '}
          <button className="text-orange-600 underline" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
        </div>
      )}
      {status === 'ready' && (products.length ? (
        <div ref={rowRef} className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-hide pb-3">
          {products.map((product) => (
            <div key={product.product_code}
              className="flex flex-col shrink-0 snap-start w-[calc(50%-0.375rem)] md:w-[calc(33.333%-0.5rem)] xl:w-[calc(25%-0.5625rem)]">
              <div className="flex-1"><ProductCard product={product} /></div>
              {product.buyerCount > 0 && <p className="text-xs text-gray-500 mt-1">{Number(product.buyerCount).toLocaleString()} buyers</p>}
            </div>
          ))}
        </div>
      ) : <p className="text-gray-500">No products available yet.</p>)}
    </section>
  );
}
