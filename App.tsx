import React, { useState, useRef } from 'react';
import { PRODUCTS } from './constants';
import { Plus, Minus, X, Download, CreditCard, ExternalLink, Smartphone, Share2 } from 'lucide-react';
import * as htmlToImage from 'html-to-image';

interface CartItem {
  id: string;
  name: string;
  qty: number;
}

interface ReceiptData {
  orderNumber: number;
  authCode: string;
  hour: string;
  minute: string;
  method: string;
  products: string[];
}

const App: React.FC = () => {
  const [deliveryHour, setDeliveryHour] = useState<string>('');
  const [deliveryMinute, setDeliveryMinute] = useState<string>('');
  const [selectedProduct, setSelectedProduct] = useState<string>('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<string>('card');
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Card fields state
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const [receipt, setReceipt] = useState<ReceiptData | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  const addProduct = (productName: string) => {
    if (!productName) return;

    setCart((prevCart) => {
      const existingItemIndex = prevCart.findIndex(item => item.name === productName);
      if (existingItemIndex >= 0) {
        const newCart = [...prevCart];
        newCart[existingItemIndex].qty += 1;
        return newCart;
      } else {
        return [...prevCart, { id: Math.random().toString(36).substr(2, 9), name: productName, qty: 1 }];
      }
    });
    setSelectedProduct('');
  };

  const updateQty = (id: string, delta: number) => {
    setCart(prevCart => {
      return prevCart.map(item => {
        if (item.id === id) {
          return { ...item, qty: item.qty + delta };
        }
        return item;
      }).filter(item => item.qty > 0);
    });
  };

  const removeItem = (id: string) => {
    setCart(prevCart => prevCart.filter(item => item.id !== id));
  };

  const getMethodLabel = (method: string) => {
    switch(method) {
      case 'card': return 'Carta di Credito';
      case 'paypal': return 'PayPal';
      case 'satispay': return 'Satispay';
      default: return method;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!deliveryHour || !deliveryMinute || cart.length === 0) {
      alert("Per favore compila l'orario e aggiungi almeno un prodotto.");
      return;
    }

    const orderNumber = Math.floor(Math.random() * 1000000);
    const authCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    const productLines = cart.map(item => `${item.name} x${item.qty}`);

    setReceipt({
      orderNumber,
      authCode,
      hour: deliveryHour,
      minute: deliveryMinute,
      method: getMethodLabel(paymentMethod),
      products: productLines
    });
  };

  const handleDownloadDigital = async () => {
    if (receiptRef.current === null) return;
    
    setIsDownloading(true);
    try {
      const dataUrl = await htmlToImage.toPng(receiptRef.current, {
        backgroundColor: '#ffffff',
        style: {
          borderRadius: '0',
          boxShadow: 'none'
        }
      });
      const link = document.createElement('a');
      link.download = `ricevuta-deliverri-${receipt?.orderNumber}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Errore nella generazione della ricevuta digitale', err);
      alert('Impossibile generare la ricevuta digitale.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleShare = async () => {
    if (receiptRef.current === null) return;
    
    try {
      const dataUrl = await htmlToImage.toPng(receiptRef.current, { backgroundColor: '#ffffff' });
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `ricevuta-${receipt?.orderNumber}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Ricevuta DeliVerri',
          text: `Ricevuta per l'ordine #${receipt?.orderNumber}`,
        });
      } else {
        handleDownloadDigital();
      }
    } catch (err) {
      console.error('Errore nella condivisione', err);
      handleDownloadDigital();
    }
  };

  if (receipt) {
    return (
      <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md text-center">
        <h2 className="text-2xl font-bold text-green-600 mb-4">Ordine Confermato ✅</h2>
        
        <div 
          ref={receiptRef}
          className="bg-white border-2 border-dashed border-gray-300 p-6 text-left font-mono text-sm mb-6 space-y-2 relative overflow-hidden"
        >
          {/* Faux receipt design */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gray-200"></div>
          <p className="font-bold text-center border-b border-dashed border-gray-300 pb-2 mb-2 text-lg">DELIVERRI 🍽️</p>
          <p className="text-center text-[10px] uppercase text-gray-500 mb-4">Ricevuta Digitale per l'Archiviazione</p>
          
          <div className="space-y-1">
            <p><span className="font-bold">ORDINE:</span> #{receipt.orderNumber}</p>
            <p><span className="font-bold">DATA:</span> {new Date().toLocaleDateString('it-IT')}</p>
            <p><span className="font-bold">RITIRO:</span> {receipt.hour}:{receipt.minute}</p>
            <p><span className="font-bold">PAGAMENTO:</span> {receipt.method}</p>
            <p><span className="font-bold">AUTH:</span> {receipt.authCode}</p>
          </div>

          <div className="mt-4 border-t border-dashed border-gray-300 pt-2">
            <p className="font-bold mb-1">PRODOTTI:</p>
            <ul className="space-y-0.5">
              {receipt.products.map((p, i) => (
                <li key={i} className="flex justify-between">
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="text-center border-t border-dashed border-gray-300 pt-4 mt-4">
            <p className="text-xs italic">Grazie per aver scelto DeliVerri!</p>
            <p className="text-[10px] mt-1 text-gray-400">Questa è una ricevuta elettronica valida ai fini gestionali.</p>
          </div>
          <div className="absolute bottom-0 left-0 w-full h-1 bg-gray-200"></div>
        </div>

        <div className="flex flex-col gap-3">
          <button 
            disabled={isDownloading}
            onClick={handleDownloadDigital}
            className="w-full py-3 px-4 bg-[#ff6f61] hover:bg-[#e85c50] text-white font-bold rounded-lg transition-colors flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
          >
            {isDownloading ? (
              <span className="animate-pulse">Generazione...</span>
            ) : (
              <>
                <Download size={20} />
                Scarica Ricevuta Digitale
              </>
            )}
          </button>

          <button 
            onClick={handleShare}
            className="w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors flex items-center justify-center gap-2 border border-gray-300"
          >
            <Share2 size={20} />
            Condividi Ricevuta
          </button>
        </div>
        
        <button 
          onClick={() => { 
            setReceipt(null); 
            setCart([]); 
            setDeliveryHour(''); 
            setDeliveryMinute(''); 
            setCardNumber(''); 
            setExpiry(''); 
            setCvv(''); 
          }}
          className="mt-6 text-gray-500 hover:text-gray-700 underline text-sm"
        >
          Nuovo Ordine
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md">
      <h1 className="text-3xl font-bold text-[#ff6f61] text-center mb-6">DeliVerri 🍽️</h1>

      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* Time Selection */}
        <div>
          <label className="block font-bold text-gray-700 mb-2">Ora del servizio:</label>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="8"
              max="17"
              placeholder="HH"
              required
              value={deliveryHour}
              onChange={(e) => setDeliveryHour(e.target.value)}
              className="w-full p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition"
            />
            <span className="font-bold text-gray-500">:</span>
            <input
              type="number"
              min="0"
              max="59"
              step="1"
              placeholder="MM"
              required
              value={deliveryMinute}
              onChange={(e) => setDeliveryMinute(e.target.value)}
              className="w-full p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition"
            />
          </div>
        </div>

        {/* Product Selection */}
        <div>
          <label htmlFor="productSelect" className="block font-bold text-gray-700 mb-2">Aggiungi prodotto:</label>
          <select
            id="productSelect"
            value={selectedProduct}
            onChange={(e) => {
                addProduct(e.target.value);
            }}
            className="w-full p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition bg-white"
          >
            <option value="">-- Seleziona un prodotto --</option>
            {PRODUCTS.map((prod) => (
              <option key={prod} value={prod}>{prod}</option>
            ))}
          </select>
        </div>

        {/* Products List */}
        {cart.length > 0 && (
          <div className="bg-gray-50 rounded-lg p-2 space-y-2 max-h-48 overflow-y-auto">
            {cart.map((item) => (
              <div key={item.id} className="flex items-center justify-between bg-white p-2 rounded shadow-sm border border-gray-100">
                <span className="text-sm font-medium text-gray-800 flex-1 truncate mr-2" title={item.name}>
                  {item.name}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                   <span className="text-sm font-bold w-6 text-center">{item.qty}</span>
                   <button 
                     type="button" 
                     onClick={() => updateQty(item.id, 1)}
                     className="p-1 bg-green-500 text-white rounded hover:bg-green-600 transition"
                   >
                     <Plus size={14} />
                   </button>
                   <button 
                     type="button" 
                     onClick={() => updateQty(item.id, -1)}
                     className="p-1 bg-red-500 text-white rounded hover:bg-red-600 transition"
                   >
                     <Minus size={14} />
                   </button>
                   <button 
                     type="button" 
                     onClick={() => removeItem(item.id)}
                     className="p-1 bg-gray-400 text-white rounded hover:bg-gray-500 transition ml-1"
                   >
                     <X size={14} />
                   </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Payment Method */}
        <div>
          <label htmlFor="paymentMethod" className="block font-bold text-gray-700 mb-2">Metodo di pagamento:</label>
          <select
            id="paymentMethod"
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition bg-white"
          >
            <option value="card">Carta di Credito</option>
            <option value="paypal">PayPal</option>
            <option value="satispay">Satispay</option>
          </select>
        </div>

        {/* Dynamic Payment Fields */}
        <div className="min-h-[120px]">
          {paymentMethod === 'card' && (
            <div className="space-y-3 bg-gray-50 p-4 rounded-lg border border-gray-200 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex items-center gap-2 mb-1 text-[#ff6f61]">
                <CreditCard size={18} />
                <span className="text-xs font-bold uppercase tracking-wider">Dettagli Carta</span>
              </div>
              <input
                type="text"
                placeholder="Numero Carta"
                required={paymentMethod === 'card'}
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                className="w-full p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition"
              />
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="MM/AA"
                  required={paymentMethod === 'card'}
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="w-1/2 p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition"
                />
                <input
                  type="text"
                  placeholder="CVV"
                  required={paymentMethod === 'card'}
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value)}
                  className="w-1/2 p-3 rounded-lg border border-gray-300 focus:border-[#ff6f61] focus:ring-2 focus:ring-[#ff6f61] focus:ring-opacity-50 outline-none transition"
                />
              </div>
            </div>
          )}

          {paymentMethod === 'paypal' && (
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 text-blue-800 text-sm animate-in fade-in slide-in-from-top-2 duration-300 flex flex-col items-center text-center gap-2">
              <div className="flex items-center gap-2 text-blue-600">
                <ExternalLink size={20} />
                <span className="font-bold">PayPal</span>
              </div>
              <p>Verrai reindirizzato al sito sicuro di PayPal per completare la transazione al termine dell'ordine.</p>
            </div>
          )}

          {paymentMethod === 'satispay' && (
            <div className="bg-red-50 p-4 rounded-lg border border-red-200 text-red-800 text-sm animate-in fade-in slide-in-from-top-2 duration-300 flex flex-col items-center text-center gap-2">
              <div className="flex items-center gap-2 text-red-600">
                <Smartphone size={20} />
                <span className="font-bold">Satispay</span>
              </div>
              <p>Dopo l'invio dell'ordine, apri l'app Satispay sul tuo smartphone per autorizzare il pagamento.</p>
            </div>
          )}
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full py-3 bg-[#ff6f61] hover:bg-[#e85c50] text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all transform hover:-translate-y-0.5"
        >
          Invia Ordine
        </button>
      </form>
    </div>
  );
};

export default App;