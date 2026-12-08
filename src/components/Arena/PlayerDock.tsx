"use client";

import SkillPanel from "./SkillPanel";
import type { Skill } from "@/hooks/useSkills";

export type ActivePlayer = {
  id: string;
  position: number;
  name: string;
  avatarUrl: string | null;
  isMe: boolean;
};

type PlayerDockProps = {
  showSkills: boolean;
  onToggleSkills: () => void;
  isSkillLoading: boolean;
  skillList: Skill[];
  activePlayers: ActivePlayer[];
  onUseSkill: (skillId: number, hargaPoin: number) => void; // <-- TAMBAHAN BARU
};

export default function PlayerDock({
  showSkills,
  onToggleSkills,
  isSkillLoading,
  skillList,
  activePlayers,
  onUseSkill, // <-- TERIMA PROP
}: PlayerDockProps) {
  return (
    <div className="flex flex-row lg:flex-col gap-4 lg:gap-5 items-center lg:items-start justify-center lg:justify-end h-auto lg:h-full w-full pb-0 lg:pb-4 order-2 lg:order-1">
      <div className="relative">
        <SkillPanel
          isOpen={showSkills}
          isLoading={isSkillLoading}
          skillList={skillList}
          onUseSkill={onUseSkill} // <-- LEMPAR KE SKILL PANEL
        />

        <button
          onClick={onToggleSkills}
          className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-[#ffc94a]/40 bg-gradient-to-br from-[#5740a0] to-[#3a2a6b] p-3 shadow-[0_6px_20px_rgba(120,88,202,0.45)] transition-transform hover:scale-105 lg:h-16 lg:w-16"
        >
          <img
            src="/images/icon-pedang.png"
            alt="Serang"
            className="w-full h-full object-contain drop-shadow-md"
          />
        </button>
      </div>

      <div className="flex gap-2 rounded-2xl border border-purple-500/30 bg-[#1b1238]/85 px-3 py-2 shadow-[0_10px_30px_rgba(8,4,18,0.45)] backdrop-blur-sm lg:px-4 lg:py-3">
        {activePlayers.map((player) => {
          const finalAvatarUrl = player.avatarUrl || `https://api.dicebear.com/7.x/micah/svg?seed=${encodeURIComponent(player.name)}`;

          return (
            <div
              key={player.id}
              title={player.name}
              className={`group relative h-10 w-10 cursor-pointer overflow-hidden rounded-full bg-[#2b1f4d] border-2 xl:h-12 xl:w-12 ${
                player.isMe
                  ? "border-[#39C936] shadow-[0_0_14px_rgba(57,201,54,0.55)]"
                  : "border-purple-500/40"
              }`}
            >
              <img
                src={finalAvatarUrl}
                alt={`Pemain ${player.name}`}
                className="w-full h-full object-cover object-top"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}