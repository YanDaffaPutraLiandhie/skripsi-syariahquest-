"use client";

interface DiceControlProps {
  diceValue: number;
  disabled: boolean;
  onRoll: () => void;
}

export default function DiceControl({ diceValue, disabled, onRoll }: DiceControlProps) {
  
  // Komponen Titik Dadu
  const Dot = () => <div className="w-3 h-3 md:w-4 md:h-4 bg-[#5B5288] rounded-full shadow-inner"></div>;

  const renderDiceFace = (val: number) => {
    const displayVal = val > 6 ? 6 : val; 

    return (
      <div className={`w-20 h-20 md:w-24 md:h-24 bg-white rounded-3xl shadow-xl flex items-center justify-center border-b-[6px] border-gray-200 p-3 md:p-4 transition-transform duration-75 ${disabled && val !== 6 ? 'scale-95 opacity-80' : 'scale-100'}`}>
        {displayVal === 1 && <Dot />}
        {displayVal === 2 && (
          <div className="flex w-full h-full justify-between">
            <div className="self-start"><Dot /></div>
            <div className="self-end"><Dot /></div>
          </div>
        )}
        {displayVal === 3 && (
          <div className="flex w-full h-full justify-between">
            <div className="self-start"><Dot /></div>
            <div className="self-center"><Dot /></div>
            <div className="self-end"><Dot /></div>
          </div>
        )}
        {displayVal === 4 && (
          <div className="grid grid-cols-2 grid-rows-2 w-full h-full place-items-center">
            <Dot /><Dot /><Dot /><Dot />
          </div>
        )}
        {displayVal === 5 && (
          <div className="relative w-full h-full">
            <div className="absolute top-0 left-0"><Dot /></div>
            <div className="absolute top-0 right-0"><Dot /></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2"><Dot /></div>
            <div className="absolute bottom-0 left-0"><Dot /></div>
            <div className="absolute bottom-0 right-0"><Dot /></div>
          </div>
        )}
        {displayVal === 6 && (
          <div className="grid grid-cols-2 grid-rows-3 w-full h-full place-items-center gap-y-1">
            <Dot /><Dot /><Dot /><Dot /><Dot /><Dot />
          </div>
        )}
      </div>
    );
  };

  return (
    // FIX: Tambah w-full dan max-w-[280px] agar kotak putih tidak melar memenuhi layar
    <div className="flex w-full max-w-[280px] flex-col items-center justify-center gap-6 rounded-[2rem] border border-purple-500/30 bg-[#1b1238]/85 p-6 shadow-[0_10px_30px_rgba(8,4,18,0.5)] backdrop-blur-sm md:p-8">
       <div className={`${disabled && diceValue !== 6 ? 'animate-pulse' : ''}`}>
          {renderDiceFace(diceValue)}
       </div>
       <button 
          onClick={onRoll} 
          disabled={disabled}
          className="w-full rounded-2xl bg-gradient-to-r from-[#ffc94a] to-[#fbd36e] px-8 py-4 text-center font-black text-[#251a3d] shadow-[0_6px_24px_rgba(255,201,74,0.35)] transition-all hover:brightness-110 active:translate-y-1 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {disabled ? "MENUNGGU..." : "LEMPAR DADU 🎲"}
       </button>
    </div>
  );
}