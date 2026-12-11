export default async function TestToursPage() {
  try {
    const res = await fetch("http://localhost:3000/api/v1/tours?limit=10", {
      cache: "no-store",
    });
    
    if (!res.ok) {
      return (
        <div className="p-8">
          <h1 className="text-2xl font-bold text-red-600">خطا در دریافت داده</h1>
          <p>Status: {res.status}</p>
          <p>Status Text: {res.statusText}</p>
        </div>
      );
    }
    
    const data = await res.json();
    
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">تست دریافت تورها</h1>
        
        <div className="bg-green-100 p-4 rounded mb-4">
          <p><strong>Success:</strong> {data.success ? "✅" : "❌"}</p>
          <p><strong>Total Tours:</strong> {data.data?.length || 0}</p>
          <p><strong>Meta:</strong> {JSON.stringify(data.meta)}</p>
        </div>
        
        <h2 className="text-xl font-bold mb-2">لیست تورها:</h2>
        <div className="space-y-4">
          {data.data?.map((tour: any) => (
            <div key={tour.id} className="border p-4 rounded">
              <h3 className="font-bold">{tour.title}</h3>
              <p className="text-sm text-gray-600">Slug: {tour.slug}</p>
              <p className="text-sm text-gray-600">Description: {tour.description}</p>
              <p className="text-sm">
                <strong>Duration:</strong> {tour.durationDays} days / {tour.durationNights} nights
              </p>
              <p className="text-sm">
                <strong>Transport:</strong> {tour.transportType}
              </p>
              <p className="text-sm">
                <strong>Dates:</strong> {tour.dates?.length || 0}
              </p>
            </div>
          ))}
        </div>
        
        <details className="mt-4">
          <summary className="cursor-pointer font-bold">نمایش JSON خام</summary>
          <pre className="bg-gray-100 p-4 rounded mt-2 overflow-auto text-xs">
            {JSON.stringify(data, null, 2)}
          </pre>
        </details>
      </div>
    );
  } catch (error) {
    return (
      <div className="p-8">
        <h1 className="text-2xl font-bold text-red-600">خطای شبکه</h1>
        <pre className="bg-red-100 p-4 rounded mt-2">
          {error instanceof Error ? error.message : String(error)}
        </pre>
      </div>
    );
  }
}