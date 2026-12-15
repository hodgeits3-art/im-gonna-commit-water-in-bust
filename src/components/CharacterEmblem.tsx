import { CharacterId } from '../game/types';

interface CharacterEmblemProps {
  character: CharacterId;
  size?: number;
}

export function CharacterEmblem({ character, size = 44 }: CharacterEmblemProps) {
  if (character === 'sonic') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#1E3A8A" stroke="#3B82F6" strokeWidth="1.5" />
        {/* Ears */}
        <path d="M18 15L15 7L24 13Z" fill="#2563EB" />
        <path d="M27 13L33 8L33 16Z" fill="#2563EB" />
        <path d="M18 14L17 9L22 13Z" fill="#FDE68A" />
        {/* Three swept quills */}
        <path d="M18 15L5 14L16 21L5 25L17 28L9 34L23 31Z" fill="#2563EB" />
        {/* Head */}
        <circle cx="26" cy="24" r="11" fill="#3B82F6" />
        {/* Joined Sonic eye ridge */}
        <path d="M23 16C26 15 30 16 33 18C34 21 33 25 29 25C25 25 22 23 23 16Z" fill="#FFFFFF" />
        <ellipse cx="26.5" cy="21" rx="1.6" ry="2.5" fill="#10B981" />
        <ellipse cx="30.5" cy="21" rx="1.6" ry="2.5" fill="#10B981" />
        <circle cx="26.8" cy="21" r="0.8" fill="#0F172A" />
        <circle cx="30.8" cy="21" r="0.8" fill="#0F172A" />
        {/* Peach muzzle & smile */}
        <ellipse cx="29.5" cy="28" rx="7.2" ry="4.8" fill="#FDE68A" />
        <path d="M26 29.5C28.5 31 32 30.5 33.5 29" stroke="#92400E" strokeWidth="1.2" strokeLinecap="round" />
        <ellipse cx="35.5" cy="25.5" rx="2.2" ry="1.6" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'tails') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#9A3412" stroke="#FB923C" strokeWidth="1.5" />
        {/* Tall fox ears with white inner */}
        <path d="M14 21L11 7L22 15Z" fill="#F97316" />
        <path d="M26 15L37 7L34 21Z" fill="#F97316" />
        <path d="M15 19L13.5 10.5L20 15.5Z" fill="#FFFFFF" />
        <path d="M28 15.5L34.5 10.5L33 19Z" fill="#FFFFFF" />
        {/* Cheek tufts */}
        <path d="M13 26L8 28L13 30L10 33L16 32Z" fill="#FFFFFF" />
        <path d="M35 26L40 28L35 30L38 33L32 32Z" fill="#FFFFFF" />
        {/* Head */}
        <circle cx="24" cy="25" r="10.5" fill="#FB923C" />
        {/* 3 Forehead bangs */}
        <path d="M22 15L24 9L25.5 14.5L28.5 10.5L27 16Z" fill="#FB923C" />
        {/* White muzzle */}
        <ellipse cx="24" cy="30" rx="8.5" ry="5" fill="#FFFFFF" />
        {/* Blue eyes */}
        <ellipse cx="20.5" cy="23.5" rx="2.8" ry="3.8" fill="#FFFFFF" />
        <ellipse cx="27.5" cy="23.5" rx="2.8" ry="3.8" fill="#FFFFFF" />
        <ellipse cx="21" cy="23.5" rx="1.5" ry="2.2" fill="#38BDF8" />
        <ellipse cx="28" cy="23.5" rx="1.5" ry="2.2" fill="#38BDF8" />
        <circle cx="21" cy="23.5" r="0.8" fill="#0F172A" />
        <circle cx="28" cy="23.5" r="0.8" fill="#0F172A" />
        <circle cx="24" cy="28" r="1.7" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'knuckles') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#7F1D1D" stroke="#EF4444" strokeWidth="1.5" />
        {/* Heavy hanging dreadlocks */}
        <path d="M15 17C10 20 8 28 10 36L16 35C15 28 16 24 18 22Z" fill="#DC2626" />
        <path d="M18 15C13 18 11 26 13 35L19 34C18 27 19 23 20 20Z" fill="#B91C1C" />
        <path d="M33 17C38 20 40 28 38 36L32 35C33 28 32 24 30 22Z" fill="#DC2626" />
        {/* Head */}
        <circle cx="24" cy="23" r="10.5" fill="#EF4444" />
        {/* Brow + Purple eyes */}
        <path d="M18 19L23 20.5L25 20.5L30 19" stroke="#7F1D1D" strokeWidth="1.6" strokeLinecap="round" />
        <ellipse cx="21.5" cy="22" rx="2.5" ry="3.4" fill="#FFFFFF" />
        <ellipse cx="26.5" cy="22" rx="2.5" ry="3.4" fill="#FFFFFF" />
        <ellipse cx="22" cy="22.3" rx="1.4" ry="2" fill="#9333EA" />
        <ellipse cx="27" cy="22.3" rx="1.4" ry="2" fill="#9333EA" />
        <circle cx="22" cy="22.3" r="0.7" fill="#0F172A" />
        <circle cx="27" cy="22.3" r="0.7" fill="#0F172A" />
        {/* Muzzle */}
        <ellipse cx="24.5" cy="28.5" rx="7" ry="4.5" fill="#FDE68A" />
        <ellipse cx="25" cy="26.5" rx="2" ry="1.5" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'amy') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#9D174D" stroke="#F472B6" strokeWidth="1.5" />
        {/* Ears */}
        <path d="M17 16L14 8L23 13Z" fill="#F472B6" />
        <path d="M26 13L33 9L32 17Z" fill="#F472B6" />
        {/* Bobbed pink quills */}
        <ellipse cx="14" cy="25" rx="5.5" ry="4" transform="rotate(-15 14 25)" fill="#EC4899" />
        <ellipse cx="14.5" cy="31" rx="5.5" ry="3.5" transform="rotate(-10 14.5 31)" fill="#EC4899" />
        {/* Head */}
        <circle cx="25" cy="24" r="10.5" fill="#F472B6" />
        {/* Signature Red Headband */}
        <path d="M15 17C19 13.5 31 13.5 34.5 17.5L34 20.5C29 17.5 20 17.5 15.5 20Z" fill="#EF4444" />
        {/* Green eyes with lashes */}
        <ellipse cx="25.5" cy="22.5" rx="2.6" ry="3.6" fill="#FFFFFF" />
        <ellipse cx="30" cy="22.5" rx="2.4" ry="3.4" fill="#FFFFFF" />
        <ellipse cx="26.2" cy="22.5" rx="1.4" ry="2.2" fill="#10B981" />
        <ellipse cx="30.5" cy="22.5" rx="1.3" ry="2.1" fill="#10B981" />
        <circle cx="26.2" cy="22.5" r="0.7" fill="#0F172A" />
        <circle cx="30.5" cy="22.5" r="0.7" fill="#0F172A" />
        {/* Peach muzzle */}
        <ellipse cx="28" cy="28.5" rx="6.6" ry="4.4" fill="#FDE68A" />
        <circle cx="33.5" cy="26.5" r="1.8" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'shadow') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#0F172A" stroke="#EF4444" strokeWidth="1.8" />
        {/* Upward black quills + crimson stripes */}
        <path d="M18 15L5 9L15 20L5 22L17 27L9 34L24 30Z" fill="#1E293B" />
        <path d="M8 11L17 16L16 18.5L7 13.5Z" fill="#EF4444" />
        <path d="M7 22L17 24L16.5 26L7 24.2Z" fill="#EF4444" />
        {/* Ears */}
        <path d="M18 14L15 7L24 12Z" fill="#1E293B" />
        {/* Head */}
        <circle cx="26" cy="24" r="10.5" fill="#1E293B" />
        {/* Crimson eye markings & eyes */}
        <path d="M22 18.5L26 16L33 17.5" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="26.5" cy="21.5" rx="2.6" ry="3.8" fill="#FFFFFF" />
        <ellipse cx="30.8" cy="21.5" rx="2.4" ry="3.5" fill="#FFFFFF" />
        <ellipse cx="27.2" cy="21.8" rx="1.5" ry="2.3" fill="#EF4444" />
        <ellipse cx="31.2" cy="21.8" rx="1.4" ry="2.2" fill="#EF4444" />
        <circle cx="27.2" cy="21.8" r="0.7" fill="#0F172A" />
        <circle cx="31.2" cy="21.8" r="0.7" fill="#0F172A" />
        {/* Muzzle */}
        <ellipse cx="29" cy="28" rx="6.6" ry="4.5" fill="#FDE68A" />
        <ellipse cx="35" cy="26" rx="2" ry="1.5" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'trip') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#92400E" stroke="#F59E0B" strokeWidth="1.5" />
        {/* Armored Sungazer crest spikes */}
        <path d="M17 14L8 8L15 19L6 22L16 27L10 34L22 30Z" fill="#D97706" />
        <path d="M21 12L17 6L24 11Z" fill="#F59E0B" />
        {/* Head */}
        <circle cx="25.5" cy="24.5" r="10.5" fill="#FBBF24" />
        {/* Teal sungazer brow ridge */}
        <rect x="20" y="15.5" width="13.5" height="3.2" rx="1.5" fill="#10B981" />
        {/* Eyes */}
        <ellipse cx="26.5" cy="22" rx="2.7" ry="3.6" fill="#FFFFFF" />
        <ellipse cx="31" cy="22" rx="2.3" ry="3.2" fill="#FFFFFF" />
        <ellipse cx="27.2" cy="22" rx="1.5" ry="2.2" fill="#D97706" />
        <ellipse cx="31.5" cy="22" rx="1.3" ry="2" fill="#D97706" />
        <circle cx="27.2" cy="22" r="0.7" fill="#0F172A" />
        <circle cx="31.5" cy="22" r="0.7" fill="#0F172A" />
        {/* Cream lizard snout */}
        <ellipse cx="28.5" cy="28.5" rx="6.8" ry="4.4" fill="#FEF3C7" />
        <circle cx="34" cy="26.8" r="1.5" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'silver') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#1E293B" stroke="#22D3EE" strokeWidth="1.6" />
        {/* Back quills */}
        <path d="M17 18L7 19L15 24L8 29L19 30Z" fill="#CBD5E1" />
        {/* Head */}
        <circle cx="25" cy="25" r="10.5" fill="#E2E8F0" />
        {/* Signature 5-quill fanned maple crest */}
        <path d="M19 18L15 7L23 15L25 5L28 15L34 7L32 18L39 14L33 21Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.9" />
        {/* Golden eyes */}
        <ellipse cx="25.5" cy="23.5" rx="2.7" ry="3.6" fill="#FFFFFF" />
        <ellipse cx="30" cy="23.5" rx="2.4" ry="3.4" fill="#FFFFFF" />
        <ellipse cx="26.2" cy="23.5" rx="1.5" ry="2.2" fill="#F59E0B" />
        <ellipse cx="30.5" cy="23.5" rx="1.4" ry="2.1" fill="#F59E0B" />
        <circle cx="26.2" cy="23.5" r="0.7" fill="#0F172A" />
        <circle cx="30.5" cy="23.5" r="0.7" fill="#0F172A" />
        {/* Peach muzzle */}
        <ellipse cx="28" cy="29.5" rx="6.5" ry="4.2" fill="#FDE68A" />
        <circle cx="33.5" cy="27.5" r="1.8" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'blaze') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#581C87" stroke="#C084FC" strokeWidth="1.5" />
        {/* Sweeping ponytail with red hair tie */}
        <path d="M17 18C10 15 6 22 7 32L14 29C14 24 16 21 19 20Z" fill="#9333EA" />
        <circle cx="8.5" cy="31" r="2.8" fill="#EC4899" />
        <rect x="15" y="16" width="3" height="5" rx="1" fill="#EF4444" />
        {/* Tall pointed cat ears */}
        <path d="M16 20L13 8L23 15Z" fill="#A855F7" />
        <path d="M27 15L35 8L34 20Z" fill="#A855F7" />
        <path d="M17 19L15 11.5L21 16Z" fill="#581C87" />
        <path d="M28 16L33 11.5L32 19Z" fill="#581C87" />
        {/* Head */}
        <circle cx="25" cy="24.5" r="10.2" fill="#A855F7" />
        {/* Crimson forehead gem */}
        <circle cx="27.5" cy="17" r="2" fill="#EF4444" />
        {/* Golden cat eyes */}
        <ellipse cx="24" cy="23" rx="2.6" ry="3.5" fill="#FFFFFF" />
        <ellipse cx="29.5" cy="23" rx="2.4" ry="3.3" fill="#FFFFFF" />
        <ellipse cx="24.5" cy="23.2" rx="1.4" ry="2.2" fill="#F59E0B" />
        <ellipse cx="30" cy="23.2" rx="1.3" ry="2.1" fill="#F59E0B" />
        <circle cx="24.5" cy="23.2" r="0.7" fill="#0F172A" />
        <circle cx="30" cy="23.2" r="0.7" fill="#0F172A" />
        {/* Cream feline muzzle */}
        <ellipse cx="27" cy="29" rx="6.6" ry="4.2" fill="#F3E8FF" />
        <path d="M28.5 26.5L31.5 26.5L30 28.5Z" fill="#0F172A" />
      </svg>
    );
  }

  if (character === 'metal') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#0F172A" stroke="#3B82F6" strokeWidth="1.6" />
        {/* Angular metallic ears */}
        <path d="M17 16L13 6L23 13Z" fill="#1D4ED8" stroke="#94A3B8" strokeWidth="1" />
        <path d="M27 13L35 7L33 17Z" fill="#1D4ED8" stroke="#94A3B8" strokeWidth="1" />
        {/* 3 Sharp metal fins */}
        <path d="M18 15L5 13L16 20L5 24L17 27L9 33L23 30Z" fill="#1E40AF" stroke="#94A3B8" strokeWidth="0.9" />
        {/* Metallic Cobalt Head */}
        <circle cx="26" cy="24" r="10.5" fill="#1D4ED8" stroke="#60A5FA" strokeWidth="1" />
        {/* Black visor screen + glowing crimson LED eyes */}
        <path d="M21 17.5L34 18.5L33 25L20.5 24.5Z" fill="#0F172A" />
        <rect x="23" y="20" width="4" height="2.4" rx="1" fill="#EF4444" />
        <rect x="28.5" y="20" width="3.8" height="2.4" rx="1" fill="#EF4444" />
        <circle cx="25.2" cy="21" r="0.7" fill="#FCA5A5" />
        <circle cx="30.6" cy="21" r="0.7" fill="#FCA5A5" />
        {/* Silver muzzle plate & sharp dark nose */}
        <ellipse cx="29.5" cy="28.5" rx="6.5" ry="4" fill="#CBD5E1" />
        <path d="M33 25.5L37.5 27L33 28.5Z" fill="#0F172A" />
      </svg>
    );
  }

  // Rouge the Bat
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#1E293B" stroke="#EC4899" strokeWidth="1.6" />
      {/* Bat wing silhouette hint */}
      <path d="M7 28L14 19L16 32Z" fill="#334155" />
      {/* Tall bat ears */}
      <path d="M16 19L11 5L23 14Z" fill="#FDE68A" stroke="#92400E" strokeWidth="0.8" />
      <path d="M27 14L36 6L34 19Z" fill="#FDE68A" stroke="#92400E" strokeWidth="0.8" />
      <path d="M16.5 18L13.5 9L21 15Z" fill="#334155" />
      <path d="M28.5 15L34 9.5L32.5 18Z" fill="#334155" />
      {/* Cream-tan head */}
      <circle cx="25" cy="24.5" r="10.2" fill="#FDE68A" />
      {/* Swooped white bangs */}
      <path d="M16 19C20 12 31 12 35 20C31 18 27 17 22 19C19 20 17 20 16 19Z" fill="#F8FAFC" />
      {/* Teal eyeshadow & turquoise eyes */}
      <ellipse cx="25" cy="21.5" rx="2.8" ry="2.2" fill="#14B8A6" />
      <ellipse cx="30" cy="21.5" rx="2.5" ry="2" fill="#14B8A6" />
      <ellipse cx="25" cy="23.5" rx="2.5" ry="3.2" fill="#FFFFFF" />
      <ellipse cx="30" cy="23.5" rx="2.3" ry="3" fill="#FFFFFF" />
      <ellipse cx="25.5" cy="23.5" rx="1.4" ry="2" fill="#0D9488" />
      <ellipse cx="30.4" cy="23.5" rx="1.3" ry="1.9" fill="#0D9488" />
      <circle cx="25.5" cy="23.5" r="0.7" fill="#0F172A" />
      <circle cx="30.4" cy="23.5" r="0.7" fill="#0F172A" />
      <circle cx="32" cy="27.5" r="1.6" fill="#0F172A" />
    </svg>
  );
}
