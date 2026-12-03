import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { ResumeData } from "@/lib/resume-schema";

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 11, fontFamily: "Helvetica" },
  name: { fontSize: 20, fontWeight: "bold", marginBottom: 4 },
  title: { fontSize: 12, color: "#555", marginBottom: 8 },
  contact: { fontSize: 10, color: "#555", marginBottom: 12 },
  section: { fontSize: 13, fontWeight: "bold", marginTop: 12, marginBottom: 6, borderBottom: "1px solid #ccc", paddingBottom: 2 },
  itemTitle: { fontSize: 11, fontWeight: "bold" },
  itemSub: { fontSize: 10, color: "#555", marginBottom: 2 },
  bullet: { fontSize: 10, marginLeft: 12, marginBottom: 2 },
  text: { fontSize: 10, marginBottom: 4 },
  skillLine: { fontSize: 10, marginBottom: 2 },
});

export function ResumePDF({ data, template }: { data: ResumeData; template: string }) {
  const p = data.personal;
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.name}>{p.fullName || "Your Name"}</Text>
        {p.jobTitle ? <Text style={styles.title}>{p.jobTitle}</Text> : null}
        <Text style={styles.contact}>
          {[p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean).join(" | ")}
        </Text>

        {data.summary ? (
          <>
            <Text style={styles.section}>Summary</Text>
            <Text style={styles.text}>{data.summary}</Text>
          </>
        ) : null}

        {data.skills.length > 0 ? (
          <>
            <Text style={styles.section}>Skills</Text>
            {data.skills.map((g, i) => (
              <Text key={i} style={styles.skillLine}>
                {g.category}: {g.items.join(", ")}
              </Text>
            ))}
          </>
        ) : null}

        {data.experience.length > 0 ? (
          <>
            <Text style={styles.section}>Experience</Text>
            {data.experience.map((e, i) => (
              <View key={i} style={{ marginBottom: 8 }}>
                <Text style={styles.itemTitle}>{e.role} — {e.company}</Text>
                <Text style={styles.itemSub}>{e.location} | {e.startDate} - {e.current ? "Present" : e.endDate}</Text>
                {e.bullets.map((b, j) => (
                  <Text key={j} style={styles.bullet}>• {b}</Text>
                ))}
              </View>
            ))}
          </>
        ) : null}

        {data.projects.length > 0 ? (
          <>
            <Text style={styles.section}>Projects</Text>
            {data.projects.map((pr, i) => (
              <View key={i} style={{ marginBottom: 8 }}>
                <Text style={styles.itemTitle}>{pr.name} {pr.link ? `(${pr.link})` : ""}</Text>
                {pr.techStack.length > 0 ? <Text style={styles.itemSub}>{pr.techStack.join(", ")}</Text> : null}
                {pr.bullets.map((b, j) => (
                  <Text key={j} style={styles.bullet}>• {b}</Text>
                ))}
              </View>
            ))}
          </>
        ) : null}

        {data.education.length > 0 ? (
          <>
            <Text style={styles.section}>Education</Text>
            {data.education.map((ed, i) => (
              <View key={i} style={{ marginBottom: 6 }}>
                <Text style={styles.itemTitle}>{ed.degree}</Text>
                <Text style={styles.itemSub}>{ed.institute} | {ed.startYear} - {ed.endYear} {ed.cgpa ? `| CGPA: ${ed.cgpa}` : ""}</Text>
              </View>
            ))}
          </>
        ) : null}

        {data.certifications.length > 0 ? (
          <>
            <Text style={styles.section}>Certifications</Text>
            {data.certifications.map((c, i) => (
              <Text key={i} style={styles.text}>{c.name} — {c.issuer} ({c.year}) {c.link ? c.link : ""}</Text>
            ))}
          </>
        ) : null}

        {data.achievements.length > 0 ? (
          <>
            <Text style={styles.section}>Achievements</Text>
            {data.achievements.map((a, i) => (
              <Text key={i} style={styles.bullet}>• {a}</Text>
            ))}
          </>
        ) : null}

        {data.languages.length > 0 ? (
          <>
            <Text style={styles.section}>Languages</Text>
            <Text style={styles.text}>{data.languages.map((l) => `${l.name} (${l.level})`).join(", ")}</Text>
          </>
        ) : null}
      </Page>
    </Document>
  );
}
