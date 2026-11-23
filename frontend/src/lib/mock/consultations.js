// Fictional sample consultation records, keyed by appointment id (only COMPLETED appointments have one).
export const MOCK_SUMMARIES = {
  9004: {
    diagnosis: "Mild high blood pressure. No signs of heart problems on examination.",
    advice: "Reduce salt in meals, walk for 30 minutes daily and check your blood pressure at home each morning. Review again in 4 weeks.",
    prescription: [
      { medicine: "Amlodipine", dosage: "5 mg", frequency: "Once a day, in the morning", duration: "30 days" },
      { medicine: "Vitamin D3", dosage: "1000 IU", frequency: "Once a day", duration: "60 days" },
    ],
  },
};
