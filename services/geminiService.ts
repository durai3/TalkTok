import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { UserProfile, Feedback } from '../types';

// IMPORTANT: Do not use GoogleGenerativeAI, use GoogleGenAI from @google/genai
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Models
const MODEL_FAST = 'gemini-2.5-flash';
const MODEL_SMART = 'gemini-3-pro-preview';
const MODEL_TTS = 'gemini-2.5-flash-preview-tts';

/**
 * Parses a resume file to extract skills and experience summary.
 */
export const parseResume = async (fileBase64: string, mimeType: string): Promise<{ skills: string[], experience: string }> => {
  try {
    const responseSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        skills: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "List of top technical and soft skills found in the resume."
        },
        experience: {
          type: Type.STRING,
          description: "A concise 2-3 sentence summary of the candidate's professional experience level and key achievements."
        }
      },
      required: ["skills", "experience"]
    };

    const response = await ai.models.generateContent({
      model: MODEL_FAST,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: fileBase64
            }
          },
          {
            text: "Extract the candidate's skills and a brief summary of their experience from this resume."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from Gemini");
    return JSON.parse(text);

  } catch (error) {
    console.error("Error parsing resume:", error);
    throw new Error("Failed to parse resume.");
  }
};

/**
 * Generates an interview question based on context.
 */
export const generateQuestion = async (
  profile: UserProfile,
  role: string,
  company: string,
  jobDescription: string,
  history: string[] // List of previous questions asked in this session
): Promise<string> => {
  
  const prompt = `
    You are an expert technical interviewer.
    Candidate Profile Summary: ${profile.resumeExperience}
    Candidate Skills: ${profile.resumeSkills.join(', ')}
    
    Target Role: ${role}
    Target Company: ${company}
    Job Description Snippet: ${jobDescription.slice(0, 500)}...

    Previous Questions Asked: ${JSON.stringify(history)}

    Generate ONE challenging, relevant interview question. 
    It can be behavioral, technical, or situational depending on the role.
    If there are previous questions, ensure this new one is different or a logical follow-up.
    
    CRITICAL CONSTRAINT: The question MUST be very short and spoken-style. Maximum 10-15 words.
    Do not include any preamble, just the question.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_SMART,
    contents: prompt,
  });

  return response.text || "Tell me about yourself.";
};

/**
 * Generates speech from text using Gemini TTS.
 * Returns base64 encoded PCM audio.
 */
export const generateSpeech = async (text: string): Promise<string | undefined> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_TTS,
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  } catch (error) {
    console.error("TTS Error:", error);
    return undefined;
  }
};

/**
 * Transcribes audio blob using Gemini.
 */
export const transcribeAudio = async (audioBase64: string, mimeType: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FAST, // Flash is great for transcription
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: audioBase64
            }
          },
          {
            text: "Transcribe the spoken audio exactly. Ignore silence or background noise. If no clear speech is detected, say '[No speech detected]'."
          }
        ]
      }
    });
    return response.text || "[Error transcribing]";
  } catch (error) {
    console.error("Transcription error", error);
    return "Error transcribing audio.";
  }
};

/**
 * Analyzes the answer and provides feedback.
 */
export const analyzeAnswer = async (
  question: string,
  answer: string,
  profile: UserProfile
): Promise<Feedback> => {
  
  const responseSchema: Schema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.INTEGER, description: "A score from 0 to 100 based on relevance, clarity, and depth." },
      weakPoints: { 
        type: Type.ARRAY, 
        items: { type: Type.STRING }, 
        description: "Max 3 bullet points highlighting what was missing or could be better." 
      },
      improvementTip: { type: Type.STRING, description: "One concise sentence on how to immediately improve this answer." },
      followUpQuestion: { type: Type.STRING, description: "A natural follow-up question based on their answer to dig deeper." }
    },
    required: ["score", "weakPoints", "improvementTip", "followUpQuestion"]
  };

  const prompt = `
    You are an interview coach.
    Question: "${question}"
    Candidate's Answer: "${answer}"
    
    Candidate Context: ${profile.resumeExperience}

    Analyze the answer. Be strict but constructive. 
    If the answer is too short or irrelevant, give a low score.
  `;

  const response = await ai.models.generateContent({
    model: MODEL_SMART, // Pro model for deep reasoning
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: responseSchema
    }
  });

  const text = response.text;
  if (!text) throw new Error("No feedback generated");
  return JSON.parse(text);
};