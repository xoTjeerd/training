# Mijn training: online zetten

## 1. Supabase (database en login)
1. Maak een gratis account en een nieuw project op supabase.com.
2. Ga naar **SQL Editor**, kies **New query**, plak de inhoud van `setup.sql` en klik op **Run**.
3. Ga naar **Authentication > Users > Add user > Create new user**. Vul je e-mailadres en een wachtwoord in en zet **Auto Confirm User** aan.
4. Ga naar **Authentication > Sign In / Providers** en zet **Allow new users to sign up** uit. Dan kan alleen jij inloggen.
5. Ga naar **Project Settings > API** en kopieer de **Project URL** en de **anon public key** naar `config.js`.

## 2. Hosting (Netlify)
1. Ga naar app.netlify.com/drop en log in.
2. Sleep de hele map `web` naar de pagina. Je krijgt een adres zoals `https://iets.netlify.app`.
3. Later iets veranderd? Sleep de map opnieuw naar je site, op de tab **Deploys**.

## 3. Op je iPhone
1. Open het adres in **Safari** en log in.
2. Tik op **Deel** en dan op **Zet op beginscherm**.
3. Doe op je laptop hetzelfde in de browser. Je ziet daar dezelfde sessies.
