# Návod: Jak nahrát kód na GitHub (snadno a bez terminálu)

Tento návod vás provede nahráním vaší složky s aplikací na GitHub pomocí **oficiální aplikace GitHub Desktop**. Je to mnohem jednodušší než používat příkazy v terminálu.

---

### **Krok 1: Stáhněte a nainstalujte si GitHub Desktop**

1.  Jděte na oficiální stránku: [desktop.github.com](https://desktop.github.com/)
2.  Klikněte na velké fialové tlačítko **"Download for macOS"** (nebo Windows).
3.  Po stažení soubor otevřete a aplikaci nainstalujte.

---

### **Krok 2: Přihlaste se do aplikace**

1.  Otevřete aplikaci GitHub Desktop.
2.  Zobrazí se vám uvítací obrazovka. Klikněte na **"Sign in to GitHub.com"**.
3.  Otevře se vám okno prohlížeče, kde se přihlásíte ke svému GitHub účtu. Po přihlášení povolte aplikaci přístup.
4.  Po úspěšném přihlášení se vraťte do aplikace GitHub Desktop.

---

### **Krok 3: Přidejte vaši složku s aplikací**

Toto je nejdůležitější krok. Tímto řeknete aplikaci, kterou složku z vašeho počítače chcete spravovat.

1.  V horním menu aplikace klikněte na **"File"** a poté na **"Add Local Repository..."**.
2.  Otevře se vám okno. Klikněte na modré tlačítko **"Choose..."**.
3.  **Najděte a vyberte vaši složku s aplikací na ploše** (např. `pujcovna-aplikace`) a potvrďte.
4.  Aplikace zjistí, že tato složka ještě není repozitář, a zobrazí vám zprávu. Klikněte na modrý text **"create a repository here"**.
5.  Otevře se okno **"Create a New Repository"**:
    *   **Name:** Název už bude vyplněný podle vaší složky. Nechte ho tak.
    *   **Description:** Můžete napsat krátký popis (např. "Aplikace pro půjčovnu dodávek").
    *   **Ostatní políčka nechte prázdná.**
    *   Klikněte na modré tlačítko **"Create Repository"**.

---

### **Krok 4: Zveřejněte repozitář na GitHubu**

Nyní máte kód připravený v aplikaci. Posledním krokem je nahrát ho online na váš GitHub profil.

1.  V hlavním okně aplikace uvidíte velké modré tlačítko **"Publish repository"**. Klikněte na něj.
2.  Otevře se okno **"Publish Repository"**:
    *   **Name:** Název bude předvyplněn.
    *   Ujistěte se, že **NENÍ ZAŠKRTNUTÉ** políčko "Keep this code private". Potřebujeme, aby byl kód veřejný, aby ho Vercel mohl přečíst.
    *   Klikněte na modré tlačítko **"Publish Repository"**.

Aplikace nyní nahraje všechny vaše soubory na GitHub. Může to chvilku trvat.

---

### **Krok 5: Hotovo! Ověřte si to**

1.  Jděte v prohlížeči na svůj profil na [github.com](https://github.com).
2.  V sekci "Repositories" (Repozitáře) uvidíte váš nově vytvořený a nahraný projekt.
3.  Když ho rozkliknete, uvidíte v něm všechny soubory vaší aplikace.

**Gratuluji, váš kód je nyní na GitHubu!** Můžete se vrátit k souboru `DEPLOY_GUIDE.md` a pokračovat **Částí 3: Nasazení aplikace na Vercel**.
