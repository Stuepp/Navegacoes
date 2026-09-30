import ExpeditionMap from "@/components/Map";
import RangeSlider from "@/components/RangeSlider";

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <main className="max-w-6xl mx-auto">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Navegações</h1>
          <h2 className="text-3xl text-gray-400 mb-8">Age of Discovery - Expedition Tracker</h2>
          <RangeSlider minVal={1497} maxVal={1550} />
          <ExpeditionMap />
        </div>
      </main>
    </div>
  );
}
