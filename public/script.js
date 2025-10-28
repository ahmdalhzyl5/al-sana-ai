// script.js - front-end logic (Arabic UI)
// Detect device, handle login redirect, fetch student, show greeting, mock responses, log access.

const isOnChatPage = location.pathname.endsWith("chat.html");

async function fetchStudents() {
  try {
    const res = await fetch("/students");
    if (!res.ok) throw new Error("Failed to fetch students");
    const json = await res.json();
    return json;
  } catch (err) {
    console.error(err);
    return [];
  }
}

function isMobileDevice() {
  return /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
}

if (!isOnChatPage) {
  // login page logic handled inline in index.html
} else {
  // chat page logic
  (async () => {
    const studentId = localStorage.getItem("student_id");
    if (!studentId) {
      // not logged in — redirect to login
      window.location.href = "/";
      return;
    }

    // device badge
    document.getElementById("deviceBadge").innerText = isMobileDevice() ? "هاتف محمول" : "كمبيوتر";

    // get student from server (fast)
    let student = null;
    try {
      const res = await fetch("/student/" + encodeURIComponent(studentId));
      if (res.ok) student = await res.json();
    } catch (e) { console.error(e); }

    // greeting
    const greetingEl = document.getElementById("greeting");
    const subinfoEl = document.getElementById("subinfo");
    const chatBox = document.getElementById("chatBox");
    const input = document.getElementById("messageInput");
    const form = document.getElementById("chatForm");

    const displayName = student?.name || ("طالب " + (studentId || ""));
    greetingEl.innerText = `مرحباً ${displayName}، كيف يمكنني مساعدتك اليوم؟`;
    subinfoEl.innerText = student ? `الصف: ${student.class || student.grade || "-"} — مربي/ة الصف: ${student.homeroom_teacher || "-"}` : "لم يتم العثور على بيانات الطالب";

    // log first access
    fetch("/log-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ student_id: studentId, message: "opened_chat" })
    }).catch(() => {});

    // helper to append message
    function appendMsg(text, who="ai", options={}) {
      const div = document.createElement("div");
      div.className = `msg ${who === "user" ? "user" : "ai"}`;
      if (options.typing) div.classList.add("typing");
      div.textContent = text;
      chatBox.appendChild(div);
      chatBox.scrollTop = chatBox.scrollHeight;
      return div;
    }

    // Mock rules (Arabic)
    const rules = [
      { keys: ["معلم", "رياضيات", "الرياضيات"], reply: "معلم الرياضيات هو الأستاذ سامي العلي." },
      { keys: ["موعد", "امتحان", "فيزياء"], reply: "امتحان الفيزياء يوم الإثنين القادم الساعة 10 صباحاً." },
      { keys: ["جدولي", "جدول"], reply: "لحظة... هذا هو جدولك: رياضيات، فيزياء، عربي، إنجليزي." },
      { keys: ["دروس خصوصية", "دروس خصوصيه", "خصوصي", "خصوصية", "الإنجليزية"], reply: "الطالبة مريم خليل تقدم دروس خصوصية في الإنجليزية أونلاين." },
      { keys: ["دفع", "رسوم", "كيف ادفع", "كيف أدفع"], reply: "يمكن الدفع عن طريق مكتب الحسابات أو التحويل البنكي." },
      { keys: ["مربي", "مربي الصف"], reply: `مربي الصف هو: ${student?.homeroom_teacher || "لم يتم إدخاله في الجدول"}.` },
      { keys: ["تعبان", "تعب", "ما نمت", "لم أنم", "نمت"], reply: "يبدو أنك متعب، حاول أن تنام باكراً اليوم لتكون جاهزاً غداً ❤️" },
      { keys: ["من في صفي", "طلاب في صفي", "من الطلاب"], reply: "في صفك: أحمد، لينا، فادي، نور، وسارة." },
      { keys: ["واجب", "واجبات"], reply: "حالياً لا يوجد واجبات محددة. إذا أعلن أحد المعلمين سأضيفها لاحقاً." }
    ];

    // detect night time for extra advice
    function isLateHour() {
      const h = new Date().getHours();
      return (h >= 23 || h < 6 || h === 1); // consider 23..5 and 1am as late
    }

    // On submit
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      appendMsg(text, "user");

      // log message
      fetch("/log-access", { method: "POST", headers: {"Content-Type":"application/json"}, body: JSON.stringify({ student_id: studentId, message: text }) }).catch(()=>{});

      // show typing indicator
      const typingDiv = appendMsg("المساعد يكتب...", "ai", { typing: true });

      // simulate thinking delay
      await new Promise(r => setTimeout(r, 800 + Math.random()*800));

      // choose reply by matching keys
      const lower = text.toLowerCase();
      let chosen = null;
      for (const r of rules) {
        for (const k of r.keys) {
          if (lower.includes(k)) { chosen = r.reply; break; }
        }
        if (chosen) break;
      }

      // special: if late hour, give sleep advice (overrides some replies)
      if (isLateHour()) {
        chosen = "الساعة متأخرة — أنصحك بالنوم الآن لأن لديك مدرسة غداً.";
      }

      // default fallback
      if (!chosen) {
        chosen = "عذراً، لم أفهم سؤالك. حاول كتابته بطريقة أخرى أو اطلب من المرشد/ة المساعدة 😊";
      }

      // replace typing with final
      typingDiv.classList.remove("typing");
      typingDiv.textContent = chosen;
      chatBox.scrollTop = chatBox.scrollHeight;
      input.value = "";
    });

  })();
}
