export default async function TestBackendPage() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api/v1";
  
  try {
    // تست ۱: آیا بک‌اند در دسترس است؟
    const healthCheck = await fetch(`${apiUrl}/tours?limit=1`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });

    if (!healthCheck.ok) {
      return (
        <div className="p-8 max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold text-red-600 mb-4">❌ بک‌اند پاسخ نداد</h1>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-2">
            <p><strong>URL:</strong> {apiUrl}/tours</p>
            <p><strong>Status:</strong> {healthCheck.status} {healthCheck.statusText}</p>
            <p><strong>NEXT_PUBLIC_API_URL:</strong> {process.env.NEXT_PUBLIC_API_URL || "تنظیم نشده (استفاده از default)"}</p>
          </div>
          
          <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <h2 className="font-bold mb-2">راه‌حل‌ها:</h2>
            <ol className="list-decimal list-inside space-y-1 text-sm">
              <li>بک‌اند را چک کن: <code className="bg-gray-100 px-2 py-1 rounded">cd apps/api && npm run start:dev</code></li>
              <li>در مرورگر باز کن: <a href="http://localhost:3000/api/v1/tours?limit=1" className="text-blue-600 underline">http://localhost:3000/api/v1/tours?limit=1</a></li>
              <li>اگر خطای CORS داد، در <code className="bg-gray-100 px-2 py-1 rounded">apps/api/src/main.ts</code> مطمئن شو <code className="bg-gray-100 px-2 py-1 rounded">localhost:3002</code> در origin هست</li>
            </ol>
          </div>
        </div>
      );
    }

    // تست ۲: آیا داده درست می‌آید؟
    const data = await healthCheck.json();
    
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-green-600 mb-4">✅ اتصال بک‌اند موفق بود</h1>
        
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-2 mb-6">
          <p><strong>URL:</strong> {apiUrl}/tours</p>
          <p><strong>Status:</strong> {healthCheck.status}</p>
          <p><strong>Response Time:</strong> موفق</p>
          <p><strong>Tours Count:</strong> {data.data?.length || 0}</p>
        </div>

        <h2 className="text-xl font-bold mb-3">داده دریافتی:</h2>
        <details className="mb-6">
          <summary className="cursor-pointer font-bold">نمایش JSON کامل</summary>
          <pre className="bg-gray-100 p-4 rounded mt-2 overflow-auto text-xs">
            {JSON.stringify(data, null, 2)}
          </pre>
        </details>

        {data.data && data.data.length > 0 && (
          <div>
            <h2 className="text-xl font-bold mb-3">تورهای دریافتی:</h2>
            <div className="space-y-4">
              {data.data.slice(0, 3).map((tour: any) => (
                <div key={tour.id} className="border rounded-lg p-4">
                  <h3 className="font-bold text-lg">{tour.title}</h3>
                  <p className="text-sm text-gray-600">Slug: {tour.slug}</p>
                  <p className="text-sm">Duration: {tour.durationDays} days</p>
                  <p className="text-sm">Dates: {tour.dates?.length || 0}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  } catch (error) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-red-600 mb-4">❌ خطای شبکه</h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-2">
          <p><strong>URL:</strong> {apiUrl}/tours</p>
          <p><strong>Error:</strong> {error instanceof Error ? error.message : String(error)}</p>
          <p><strong>Stack:</strong></p>
          <pre className="bg-red-100 p-3 rounded text-xs overflow-auto">
            {error instanceof Error ? error.stack : "N/A"}
          </pre>
        </div>

        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h2 className="font-bold mb-2">دلایل احتمالی:</h2>
          <ul className="list-disc list-inside space-y-1 text-sm">
            <li>بک‌اند اجرا نیست</li>
            <li>پورت اشتباه است (بک‌اند روی 3000 است یا نه؟)</li>
            <li>فایروال یا آنتی‌ویروس بلوک کرده</li>
            <li>URL اشتباه است</li>
          </ul>
        </div>
      </div>
    );
  }
}