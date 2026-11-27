"use client";

import { Loader2 } from "lucide-react";
import type { Skill } from "@/hooks/useSkills";

type SkillPanelProps = {
  isOpen: boolean;
  isLoading: boolean;
  skillList: Skill[];
  onUseSkill: (skillId: number, hargaPoin: number) => void; // <-- TAMBAHAN BARU
};

export default function SkillPanel({
  isOpen,
  isLoading,
  skillList,
  onUseSkill,
}: SkillPanelProps) {
  if (!isOpen) return null;

  return (
    <div className="absolute bottom-[110%] left-0 z-40 w-[280px] rounded-2xl border border-purple-500/40 bg-[#221641] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
      <div className="flex flex-col gap-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-5 w-5 animate-spin text-[#ffc94a]" />
          </div>
        ) : skillList.length === 0 ? (
          <p className="py-2 text-center text-xs text-purple-200">
            Belum ada skill tersedia.
          </p>
        ) : (
          skillList.map((skill) => (
            <button
              key={skill.id_skill}
              title={skill.fungsi}
              onClick={() => onUseSkill(skill.id_skill, skill.harga_poin)} // <-- KLIK SKILL DISINI
              className="flex items-center justify-between rounded-xl border border-purple-500/25 bg-[#1b1238] px-3 py-3 transition-all hover:scale-[1.02] hover:border-[#ffc94a]/60 hover:bg-[#241748]"
            >
              <div className="flex items-center gap-3">
                <img
                  src={skill.icon_url}
                  alt={skill.nama_skill}
                  className="h-6 w-6 object-contain"
                />
                <span className="text-[13px] font-bold text-white">
                  {skill.nama_skill}
                </span>
              </div>
              <span className="rounded-md border border-[#ffc94a]/40 bg-[#ffc94a]/15 px-2 py-1 text-xs font-black text-[#ffc94a]">
                {skill.harga_poin} pts
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}