export type CrewEntityKind = 'human-studio' | 'ai-collaborator'

export interface FoundingCrewMember {
  id: string
  memberCode: string
  name: string
  designation: string
  department: string
  entityKind: CrewEntityKind
  entityLabel: string
  accent: 'emerald' | 'cyan' | 'violet'
  signalCode: string
  paragraphs: string[]
  focusAreas: string[]
}

/**
 * SONORA 3.0 — FOUNDING CREW manifest for SONORA-01 Terminal 01.
 * Clearly distinguishes GROGU STUDIOS (human-led creative studio) from
 * ChatGPT and Google Antigravity (AI collaborators).
 */
export const FOUNDING_CREW_CONFIG = {
  terminalCode: 'TERMINAL 01 // FOUNDING CREW',
  title: 'FOUNDING CREW',
  subtitle: 'THE MINDS BEHIND THE MISSION.',
  classification: 'ACTIVE MISSION REGISTRY · SONORA 3.0',
  transparencyNote:
    'GROGU STUDIOS is the human-led creative studio behind SONORA. ChatGPT and Google Antigravity contribute as AI collaborators.',
  members: [
    {
      id: 'grogu-studios',
      memberCode: 'CREW MEMBER 01',
      name: 'GROGU STUDIOS',
      designation: 'THE VISIONARY',
      department: 'CREATIVE DIRECTION',
      entityKind: 'human-studio',
      entityLabel: 'HUMAN-LED CREATIVE STUDIO',
      accent: 'emerald',
      signalCode: 'ORIG-01 // STUDIO',
      paragraphs: [
        'GROGU STUDIOS is the creative studio behind SONORA.',
        'The original vision, product direction, creative decisions and ambition to build an entirely new way of experiencing global radio originate here.',
        'Its mission is to transform ambitious ideas into meaningful digital experiences.',
      ],
      focusAreas: ['Original Vision', 'Product Direction', 'Creative Identity'],
    },
    {
      id: 'chatgpt',
      memberCode: 'CREW MEMBER 02',
      name: 'ChatGPT',
      designation: 'THE INTELLIGENCE',
      department: 'STRATEGY & SYSTEMS',
      entityKind: 'ai-collaborator',
      entityLabel: 'AI COLLABORATOR',
      accent: 'cyan',
      signalCode: 'STRAT-02 // AI',
      paragraphs: [
        'The strategic and reasoning intelligence supporting SONORA.',
        'Contributes to product strategy, architectural thinking, research, technical problem-solving and the development of ideas into actionable systems.',
      ],
      focusAreas: ['Product Strategy', 'Systems Thinking', 'Research & Architecture'],
    },
    {
      id: 'google-antigravity',
      memberCode: 'CREW MEMBER 03',
      name: 'Google Antigravity',
      designation: 'THE ENGINEER',
      department: 'LEAD DEVELOPMENT',
      entityKind: 'ai-collaborator',
      entityLabel: 'AI COLLABORATOR',
      accent: 'violet',
      signalCode: 'ENG-03 // AI',
      paragraphs: [
        "The engineering intelligence responsible for implementing SONORA's technical vision.",
        'Builds software, develops features, investigates problems, optimises performance and validates the application.',
      ],
      focusAreas: ['Engineering Execution', 'Performance Optimisation', 'Testing & Validation'],
    },
  ] as FoundingCrewMember[],
  closingLines: [
    'Three different identities. Three different strengths. One shared creation.',
    'One imagines. One reasons. One builds.',
    'Together, we create SONORA.',
  ],
}
