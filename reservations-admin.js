
// MALO VTC - Reservation Management
// Developed by GODZYA GROUP

(function () {

    "use strict";

    const statuses = {
        pending: "En attente",
        confirmed: "Confirmée",
        in_progress: "En cours",
        completed: "Terminée",
        declined: "Refusée",
        cancelled: "Annulée"
    };

    function escapeHTML(value) {

        return String(value ?? "").replace(
            /[&<>"']/g,
            character => ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            })[character]
        );

    }

    function formatDate(value) {

        if (!value) return "Non renseignée";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Date indisponible";
        }

        return new Intl.DateTimeFormat(
            "fr-FR",
            {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Europe/Paris"
            }
        ).format(date);

    }

    function formatPrice(value) {

        if (value === null || value === undefined) {
            return "À définir";
        }

        return new Intl.NumberFormat(
            "fr-FR",
            {
                style: "currency",
                currency: "EUR"
            }
        ).format(value);

    }

    async function mount(container, onUpdated) {

        const client = window.maloSupabase;

        if (!client || !container) return;

        let reservations = [];

        container.innerHTML = `
            <div class="reservation-manager">

                <p class="reservation-intro">
                    Consultez et gérez les demandes
                    de réservation de vos clients.
                </p>

                <div class="reservation-toolbar">

                    <input
                        id="reservationSearch"
                        type="search"
                        placeholder="Rechercher une réservation..."
                        aria-label="Rechercher une réservation">

                    <select
                        id="reservationFilter"
                        aria-label="Filtrer par statut">

                        <option value="all">
                            Toutes les réservations
                        </option>

                        ${Object.entries(statuses)
                            .map(([key, label]) => `
                                <option value="${key}">
                                    ${label}
                                </option>
                            `).join("")}

                    </select>

                    <button
                        id="refreshReservations"
                        class="reservation-button">
                        Actualiser
                    </button>

                </div>

                <p id="reservationNotice"
                   role="status"
                   aria-live="polite"></p>

                <div id="reservationList"></div>

            </div>
        `;

        const list = container.querySelector(
            "#reservationList"
        );

        const notice = container.querySelector(
            "#reservationNotice"
        );

        const search = container.querySelector(
            "#reservationSearch"
        );

        const filter = container.querySelector(
            "#reservationFilter"
        );

        const refresh = container.querySelector(
            "#refreshReservations"
        );

        function showNotice(message, error = false) {

            notice.textContent = message;

            notice.style.color = error
                ? "#fca5a5"
                : "#86efac";

        }

        function render() {

            const term = search.value
                .trim()
                .toLowerCase();

            const status = filter.value;

            const filtered = reservations.filter(
                reservation => {

                    const matchesStatus =
                        status === "all" ||
                        reservation.status === status;

                    const searchable = [
                        reservation.customer_name,
                        reservation.customer_email,
                        reservation.customer_phone,
                        reservation.pickup_address,
                        reservation.destination_address,
                        reservation.service_type
                    ].join(" ").toLowerCase();

                    return matchesStatus &&
                        searchable.includes(term);

                }
            );

            if (!filtered.length) {

                list.innerHTML = `
                    <div class="reservation-empty">
                        <h3>Aucune réservation</h3>
                        <p>
                            Aucune demande ne correspond
                            à votre recherche.
                        </p>
                    </div>
                `;

                return;

            }

            list.innerHTML = filtered.map(r => `

                <article class="reservation-card">

                    <div class="reservation-header">

                        <h3>
                            ${escapeHTML(r.customer_name)}
                        </h3>

                        <span class="reservation-status">
                            ${escapeHTML(
                                statuses[r.status] || r.status
                            )}
                        </span>

                    </div>

                    <div class="reservation-details">

                        <p>
                            <strong>E-mail :</strong>
                            ${escapeHTML(r.customer_email)}
                        </p>

                        <p>
                            <strong>Téléphone :</strong>
                            ${escapeHTML(r.customer_phone)}
                        </p>

                        <p>
                            <strong>Départ :</strong>
                            ${escapeHTML(r.pickup_address)}
                        </p>

                        <p>
                            <strong>Destination :</strong>
                            ${escapeHTML(r.destination_address)}
                        </p>

                        <p>
                            <strong>Date et heure :</strong>
                            ${escapeHTML(
                                formatDate(r.pickup_datetime)
                            )}
                        </p>

                        <p>
                            <strong>Passagers :</strong>
                            ${escapeHTML(r.passengers)}
                        </p>

                        <p>
                            <strong>Service :</strong>
                            ${escapeHTML(r.service_type)}
                        </p>

                        <p>
                            <strong>Message du client :</strong>
                            ${escapeHTML(
                                r.customer_message || "Aucun"
                            )}
                        </p>

                        <p>
                            <strong>Tarif actuel :</strong>
                            ${escapeHTML(
                                formatPrice(r.final_price)
                            )}
                        </p>

                    </div>

                    <form
                        class="reservation-form"
                        data-id="${escapeHTML(r.id)}">

                        <label>Statut de la réservation

                            <select name="status" required>

                                ${Object.entries(statuses)
                                    .map(([key, label]) => `
                                        <option
                                            value="${key}"
                                            ${r.status === key
                                                ? "selected"
                                                : ""}>
                                            ${label}
                                        </option>
                                    `).join("")}

                            </select>

                        </label>

                        <label>Tarif final (€)

                            <input
                                name="final_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value="${escapeHTML(
                                    r.final_price ?? ""
                                )}">

                        </label>

                        <label>Notes administratives privées

                            <textarea
                                name="admin_notes"
                                rows="4">${escapeHTML(
                                    r.admin_notes || ""
                                )}</textarea>

                        </label>

                        <button
                            type="submit"
                            class="reservation-button">

                            Enregistrer les modifications

                        </button>

                        <p class="reservation-feedback"
                           role="status"></p>

                    </form>

                </article>

            `).join("");

        }

        async function loadReservations() {

            refresh.disabled = true;

            showNotice("Chargement des réservations...");

            try {

                const { data, error } = await client
                    .from("reservations")
                    .select(`
                        id,
                        customer_name,
                        customer_email,
                        customer_phone,
                        pickup_address,
                        destination_address,
                        pickup_datetime,
                        passengers,
                        service_type,
                        customer_message,
                        admin_notes,
                        final_price,
                        status,
                        created_at
                    `)
                    .order("created_at", {
                        ascending: false
                    });

                if (error) throw error;

                reservations = data || [];

                render();

                showNotice(
                    reservations.length +
                    " réservation(s) disponible(s)."
                );

            } catch (error) {

                reservations = [];

                list.replaceChildren();

                showNotice(
                    "Impossible de charger les réservations.",
                    true
                );

            } finally {

                refresh.disabled = false;

            }

        }

        list.addEventListener(
            "submit",
            async function (event) {

                const form = event.target;

                if (!form.matches(".reservation-form")) {
                    return;
                }

                event.preventDefault();

                const button = form.querySelector(
                    'button[type="submit"]'
                );

                const feedback = form.querySelector(
                    ".reservation-feedback"
                );

                const values = new FormData(form);

                const status = values.get("status");

                const rawPrice = String(
                    values.get("final_price") ?? ""
                ).trim();

                const price = rawPrice === ""
                    ? null
                    : Number(rawPrice);

                if (
                    !Object.hasOwn(statuses, status) ||
                    (
                        price !== null &&
                        (
                            !Number.isFinite(price) ||
                            price < 0
                        )
                    )
                ) {

                    feedback.textContent =
                        "Veuillez vérifier les informations.";

                    return;

                }

                button.disabled = true;

                button.textContent =
                    "Enregistrement...";

                try {

                    const { data, error } = await client
                        .from("reservations")
                        .update({
                            status: status,
                            final_price: price,
                            admin_notes: String(
                                values.get("admin_notes") || ""
                            ).trim()
                        })
                        .eq("id", form.dataset.id)
                        .select("id")
                        .single();

                    if (error || !data) {

                        throw new Error(
                            "Modification non autorisée."
                        );

                    }

                    await loadReservations();

                    showNotice(
                        "Réservation mise à jour avec succès."
                    );

                    if (typeof onUpdated === "function") {

                        try {
                            await onUpdated();
                        } catch (error) {
                            showNotice(
                                "Réservation enregistrée. " +
                                "Statistiques indisponibles."
                            );
                        }

                    }

                } catch (error) {

                    feedback.style.color = "#fca5a5";

                    feedback.textContent =
                        "Impossible d'enregistrer les modifications.";

                } finally {

                    button.disabled = false;

                    button.textContent =
                        "Enregistrer les modifications";

                }

            }
        );

        search.addEventListener("input", render);

        filter.addEventListener("change", render);

        refresh.addEventListener(
            "click",
            loadReservations
        );

        await loadReservations();

    }

    window.MaloReservations = {
        mount: mount
    };

})();
  
