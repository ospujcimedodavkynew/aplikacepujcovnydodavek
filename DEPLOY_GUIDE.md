# NOVÝ A JEDNODUŠŠÍ NÁVOD K NASAZENÍ

Tento průvodce je navržen tak, aby byl co nejjednodušší a nejpřehlednější. Postupujte prosím přesně podle těchto kroků.

---

### **Část 1: Příprava databáze v Supabase**

Toto je jediná část, kde budeme kopírovat kód. Uděláme to ale přehledně.

1.  **Založte si projekt v Supabase:**
    *   Jděte na [supabase.com](https://supabase.com), zaregistrujte se a vytvořte **"New Project"**.
    *   Pojmenujte ho, zadejte silné heslo k databázi (dobře si ho uložte!) a vyberte region (např. `West US (North California)`).
    *   Počkejte, než se projekt vytvoří.

2.  **Spusťte SQL příkazy:**
    *   V menu vašeho projektu vlevo klikněte na ikonu databáze a poté na **"SQL Editor"**.
    *   Klikněte na **"+ New query"**.
    *   **Postupně zkopírujte, vložte a spusťte (tlačítkem "RUN") každý z následujících očíslovaných SQL bloků.** Spouštějte je jeden po druhém. Po každém by se měla zobrazit zpráva o úspěchu ("Success").

    **1. Vytvoření tabulek:**
    ```sql
    -- Vytvoření tabulky pro profily uživatelů s rolemi
    create table public.profiles (id uuid references auth.users on delete cascade not null primary key, role text default 'customer' not null);
    -- Vytvoření tabulky pro zákazníky
    create table public.customers (id uuid default gen_random_uuid() primary key, user_id uuid references auth.users on delete set null unique, full_name text not null, email text not null unique, phone text, address text, id_number text, driving_license text, driving_license_front_url text, driving_license_back_url text, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
    -- Vytvoření tabulky pro vozidla
    create table public.vehicles (id uuid default gen_random_uuid() primary key, make text not null, model text not null, license_plate text not null unique, year integer not null, vin text not null unique, stk_due_date date not null, pricing jsonb not null, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
    -- Vytvoření tabulky pro servisní historii
    create table public.service_history (id uuid default gen_random_uuid() primary key, vehicle_id uuid references public.vehicles on delete cascade not null, date date not null, description text not null, cost numeric not null, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
    -- Vytvoření tabulky pro pronájmy
    create table public.rentals (id uuid default gen_random_uuid() primary key, customer_id uuid references public.customers on delete cascade not null, vehicle_id uuid references public.vehicles on delete cascade not null, start_date timestamp with time zone not null, end_date timestamp with time zone not null, total_price numeric not null, status text not null, contract_details text, start_mileage integer, end_mileage integer, pickup_protocol jsonb, return_protocol jsonb, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
    -- Vytvoření tabulky pro faktury
    create table public.invoices (id uuid default gen_random_uuid() primary key, rental_id uuid references public.rentals on delete cascade not null, issue_date date not null, due_date date not null, amount numeric not null, status text not null, supplier jsonb not null, customer jsonb not null, items jsonb not null, variable_symbol text not null, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
    -- Vytvoření tabulky pro pozvánky
    create table public.customer_invitations (id uuid default gen_random_uuid() primary key, customer_id uuid references public.customers on delete set null, status text default 'pending' not null, created_at timestamp with time zone default timezone('utc'::text, now()) not null);
    -- Vytvoření tabulky pro nastavení
    create table public.settings (id integer primary key check (id = 1), billing_info jsonb);
    insert into public.settings (id, billing_info) values (1, '{}');
    ```

    **2. Vytvoření 'chytré' funkce pro propojování uživatelů:**
    ```sql
    create or replace function public.handle_new_user()
    returns trigger language plpgsql security definer set search_path = public
    as $$
    begin
      insert into public.profiles (id, role) values (new.id, 'customer');
      insert into public.customers (user_id, email, full_name)
      values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', 'Nový zákazník'))
      on conflict (email) 
      do update set user_id = new.id;
      return new;
    end;
    $$;
    ```

    **3. Spuštění automatizace (triggeru):**
    ```sql
    create or replace trigger on_auth_user_created
      after insert on auth.users for each row execute function public.handle_new_user();
    ```

    **4. Nastavení zabezpečení (Row Level Security - RLS):**
    ```sql
    -- Funkce pro zjištění role
    create or replace function public.get_user_role() returns text language plpgsql as $$
    declare user_role text;
    begin select role into user_role from public.profiles where id = auth.uid(); return user_role; end; $$;
    -- Zapnutí RLS
    alter table public.profiles enable row level security; alter table public.customers enable row level security; alter table public.rentals enable row level security; alter table public.invoices enable row level security;
    -- Smazání starých pravidel (pro jistotu)
    drop policy if exists "Allow admin full access" on public.customers; drop policy if exists "Allow admin full access" on public.rentals; drop policy if exists "Allow admin full access" on public.invoices; drop policy if exists "Allow admin full access" on public.profiles;
    drop policy if exists "Allow customer to view their own data" on public.customers; drop policy if exists "Allow customer to view their own data" on public.rentals; drop policy if exists "Allow customer to view their own data" on public.invoices; drop policy if exists "Allow customer to view their own data" on public.profiles;
    -- Pravidla pro Admina
    create policy "Allow admin full access" on public.customers for all using (get_user_role() = 'admin');
    create policy "Allow admin full access" on public.rentals for all using (get_user_role() = 'admin');
    create policy "Allow admin full access" on public.invoices for all using (get_user_role() = 'admin');
    create policy "Allow admin full access" on public.profiles for all using (get_user_role() = 'admin');
https://vercel.com/new/clone?repository-url=ZDE_VLOZTE_URL_VASEHO_REPOZITARE&env=REACT_APP_SUPABASE_URL,REACT_APP_SUPABASE_ANON_KEYdata"    -- Pravidla pro Zákazníka
    create policy "Allow customer to view their own  on public.customers for select using (user_id = auth.uid());
    create policy "Allow customer to view their own data" on public.rentals for select using (exists (select 1 from public.customers where customers.id = rentals.customer_id and customers.user_id = auth.uid()));
    create policy "Allow customer to view their own data" on public.invoices for select using (exists (select 1 from public.rentals join public.customers on rentals.customer_id = customers.id where invoices.rental_id = rentals.id and customers.user_id = auth.uid()));
    create policy "Allow customer to view their own data" on public.profiles for select using (id = auth.uid());
    -- Veřejné čtení pro ostatní tabulky
    create policy "Allow public read access" on public.vehicles for select using (true); create policy "Allow public read access" on public.settings for select using (true); create policy "Allow public read access" on public.customer_invitations for select using (true);
    ```

3.  **Vytvořte si administrátorský účet:**
    *   V menu vlevo jděte do **"Authentication"** (ikona postavičky).
    *   Klikněte na **"Add user"**. Zadejte **e-mail a heslo**, kterým se budete přihlašovat do administrace.
    *   Nyní jděte v menu vlevo na **"Table Editor"** (ikona tabulky).
    *   Otevřete tabulku s názvem `profiles`.
    *   U svého nově vytvořeného uživatele změňte hodnotu ve sloupci `role` z `customer` na **`admin`**. To je velmi důležité!

4.  **Získejte API Klíče (nechte si tuto stránku otevřenou):**
    *   V menu vlevo jděte do nastavení (ikona ozubeného kola) -> **"API"**.
    *   Zkopírujte si a uložte někam bokem tyto dvě hodnoty:
        1.  **Project URL**
        2.  **Project API Keys** -> klíč pod nadpisem `anon` `public`.

---

### **Část 2: Nahrání kódu na GitHub (jednoduchá metoda)**

Pro nahrání kódu z vaší složky na ploše na GitHub **bez použití terminálu** jsme pro vás připravili jednoduchý vizuální návod.

**Otevřete a postupujte prosím přesně podle souboru: `GITHUB_DESKTOP_GUIDE.md`**

Jakmile budete mít kód úspěšně nahraný na GitHubu, vraťte se sem a pokračujte další částí.

---

### **Část 3: Nasazení aplikace na Vercel**

Toto je ten zjednodušený krok.

1.  **Získejte URL vašeho GitHub repozitáře:**
    *   Jděte na stránku vašeho repozitáře na GitHubu, kde jste právě nahráli kód.
    *   Klikněte na zelené tlačítko **"< > Code"** a zkopírujte si **HTTPS** adresu. Bude vypadat nějak takto: `https://github.com/vase-jmeno/nazev-repozitare.git`.

2.  **Použijte "Kouzelné tlačítko":**
    *   **Nejdříve zkopírujte následující odkaz do textového editoru:**
        ```
        
        ```
    *   **Nahraďte `ZDE_VLOZTE_URL_VASEHO_REPOZITARE`** za URL adresu vašeho GitHub repozitáře, kterou jste si zkopírovali v kroku 1.
    *   **Nyní tento upravený odkaz vložte do prohlížeče a otevřete ho.**

3.  **Dokončete nasazení na Vercelu:**
    *   Vercel vás požádá o přihlášení přes GitHub. Udělejte to.
    *   Zobrazí se vám stránka pro vytvoření nového projektu. Vercel už bude mít předvyplněný váš repozitář.
    *   Pojmenujte si projekt (např. "pujcovna-dodavek").
    *   Sjeďte níže do sekce **"Environment Variables"** (Proměnné prostředí).
    *   Zde uvidíte dvě políčka. Vložte do nich klíče, které jste si uložili ze Supabase:
        *   Do pole `REACT_APP_SUPABASE_URL` vložte vaši **Project URL**.
        *   Do pole `REACT_APP_SUPABASE_ANON_KEY` vložte váš **`anon public` klíč**.
    *   Klikněte na modré tlačítko **"Deploy"**.
    *   Počkejte několik minut. Vercel si sám stáhne kód, nainstaluje vše potřebné a nasadí aplikaci.

---

### **Část 4: Finální propojení**

Už jsme skoro v cíli!

1.  Po úspěšném nasazení vám Vercel ukáže gratulační stránku s adresou vaší aplikace (např. `https://pujcovna-dodavek.vercel.app`). **Tuto adresu si zkopírujte.**

2.  **Vraťte se do projektu v Supabase.**
    *   Jděte do **"Authentication"** (ikona postavičky) -> **"URL Configuration"**.
    *   Do pole **"Site URL"** vložte adresu vaší aplikace z Vercelu.
    *   Klikněte na **"Save"**.

### A je to! Gratuluji!

Vaše aplikace je nyní plně funkční. Můžete si otevřít její adresu a přihlásit se administrátorským účtem, který jste si vytvořili v Supabase.
