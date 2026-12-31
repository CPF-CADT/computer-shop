import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import PCBuilderSelector from './PCBuilderSelector';
import PCBuilderSummary from './PCBuilderSummary';
import { apiService } from '../../service/api';
import { useCart } from '../cart/CartContext';
import { useAuth } from '../context/AuthContext';

const components = [
  { key: 'cpu', label: 'CPU', category: 'Processors' },
  { key: 'motherboard', label: 'Motherboard', category: 'Motherboards' },
  { key: 'gpu', label: 'Graphics card', category: 'Graphics Cards' },
  { key: 'ram', label: 'RAM', category: 'Memory' },
  { key: 'storage', label: 'Storage', category: 'Storage' },
  { key: 'psu', label: 'Power supply', category: 'Power Supplies' },
  { key: 'cooler', label: 'CPU cooler', category: 'Cooling Systems' },
  { key: 'case', label: 'PC case', category: 'Computer Cases' },
  { key: 'fan', label: 'Case fan', category: 'Case Fans' },
];

export default function PCBuilderPage() {
  const { addToCart } = useCart();
  const { user } = useAuth();
  const [catalog, setCatalog] = useState({});
  const [selected, setSelected] = useState({});
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let current = true;
    setCatalog({});
    for (const component of components) {
      apiService.getProducts({ category: component.category, limit: 100, sort: 'asc', order_column: 'name' })
        .then((response) => {
          if (!current) return;
          const items = (response.data || []).filter((p) => Number(p.stock) > 0 && Number(p.price?.amount) > 0)
            .map((p) => ({
              id: p.product_code,
              name: p.name,
              price: Number(p.price.amount),
              image: p.image_path,
              brand: p.brand?.name,
              rating: Number(p.feedback?.rating || 0),
              reviews: Number(p.feedback?.totalReview || 0),
              originalProduct: p,
            }));
          setCatalog((prev) => ({ ...prev, [component.key]: { items } }));
        })
        .catch(() => {
          if (current) setCatalog((prev) => ({ ...prev, [component.key]: { error: true } }));
        });
    }
    return () => { current = false; };
  }, [reload]);

  const select = (key, id) => {
    const item = catalog[key]?.items.find((entry) => entry.id === id);
    if (item) setSelected((prev) => ({ ...prev, [key]: item }));
  };

  const remove = (key) => {
    setSelected((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const addBuild = async () => {
    if (!user?.id) {
      toast.error('Please log in to add items to your cart.');
      return;
    }
    setAdding(true);
    try {
      for (const item of Object.values(selected)) {
        await addToCart({ ...item.originalProduct, qty: 1 });
      }
    } finally {
      setAdding(false);
    }
  };

  const total = Object.values(selected).reduce((sum, item) => sum + item.price, 0);

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-2">Build your PC</h1>
      <p className="text-gray-600 mb-8">Choose components from the store catalog. Prices, stock and reviews include demo data. Check socket, memory and case compatibility before ordering.</p>
      <div className="flex flex-col md:flex-row gap-8">
        <div className="flex-1 min-w-0 space-y-6">
          {components.map(({ key, label }) => (
            <section key={key}>
              {!catalog[key] ? <p className="text-gray-500">Loading {label}...</p> :
                catalog[key].error ? (
                  <div className="bg-white rounded-lg p-4">
                    <p>Could not load {label}.</p>
                    <button className="text-orange-600 underline" onClick={() => setReload((n) => n + 1)}>Retry</button>
                  </div>
                ) : (
                  <PCBuilderSelector items={catalog[key].items} title={label}
                    selectedId={selected[key]?.id} onSelect={(id) => select(key, id)} />
                )}
            </section>
          ))}
        </div>
        <aside className="w-full md:w-80">
          <PCBuilderSummary selectedList={Object.entries(selected)} totalPrice={total}
            onRemove={remove} onAddToCart={addBuild} isAddToCartLoading={adding} />
        </aside>
      </div>
    </div>
  );
}
