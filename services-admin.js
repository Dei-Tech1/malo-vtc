
// MALO VTC - Services Management
// Developed by GODZYA GROUP

(function () {
    "use strict";

    const priceTypes = {
        fixed: "Tarif fixe",
        from: "À partir de",
        per_km: "Par kilomètre",
        per_hour: "Par heure",
        on_request: "Sur devis"
    };

    function element(tag, text, className) {
        const node = document.createElement(tag);
        if (text) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    async function mount(container, refreshStats) {
        const db = window.maloSupabase;

        container.replaceChildren();

        const root = element(
            "div", "", "services-admin"
        );

        container.appendChild(root);

        const intro = element(
            "p",
            "Gérez vos prestations et vos tarifs."
        );

        const addButton = element(
            "button",
            "+ Ajouter un service",
            "service-primary"
        );

        addButton.type = "button";

        const message = element(
            "p", "", "service-message"
        );

        message.setAttribute("role", "status");

        const editor = element(
            "div", "", "service-editor"
        );

        const list = element(
            "div", "", "service-list"
        );

        root.append(
            intro,
            addButton,
            message,
            editor,
            list
        );

        function notify(text, error = false) {
            message.textContent = text;
            message.className = error
                ? "service-message error"
                : "service-message success";
        }

        function formatPrice(service) {
            if (
                service.price_type === "on_request" ||
                service.price === null
            ) {
                return "Sur devis";
            }

            const amount = new Intl.NumberFormat(
                "fr-FR",
                {
                    style: "currency",
                    currency: "EUR"
                }
            ).format(Number(service.price));

            switch (service.price_type) {
                case "from":
                    return "À partir de " + amount;
                case "per_km":
                    return amount + " / km";
                case "per_hour":
                    return amount + " / heure";
                default:
                    return amount;
            }
        }

        async function loadServices() {
            list.replaceChildren();

            notify("Chargement des services...");

            const { data, error } = await db
                .from("services")
                .select("*")
                .order("display_order")
                .order("created_at");

            if (error) {
                notify(
                    "Impossible de charger les services.",
                    true
                );
                return;
            }

            notify(
                data.length + " service(s) disponible(s)."
            );

            if (!data.length) {
                list.appendChild(
                    element(
                        "div",
                        "Aucun service enregistré.",
                        "service-empty"
                    )
                );
                return;
            }

            data.forEach(renderService);
        }

        function renderService(service) {
            const card = element(
                "article", "", "service-card"
            );

            const name = element(
                "h3", service.name
            );

            const description = element(
                "p", service.description || ""
            );

            const price = element(
                "strong",
                formatPrice(service),
                "service-price"
            );

            const status = element(
                "span",
                service.active ? "Actif" : "Inactif",
                service.active
                    ? "service-active"
                    : "service-inactive"
            );

            const actions = element(
                "div", "", "service-actions"
            );

            const editButton = element(
                "button",
                "Modifier",
                "service-secondary"
            );

            const toggleButton = element(
                "button",
                service.active
                    ? "Désactiver"
                    : "Activer",
                "service-secondary"
            );

            editButton.type = "button";
            toggleButton.type = "button";

            editButton.onclick = () => {
                openEditor(service);
            };

            toggleButton.onclick = async () => {
                toggleButton.disabled = true;

                try {
                    const { error } = await db
                        .from("services")
                        .update({
                            active: !service.active
                        })
                        .eq("id", service.id)
                        .select("id")
                        .single();

                    if (error) throw error;

                    await loadServices();

                    if (
                        typeof refreshStats === "function"
                    ) {
                        await refreshStats();
                    }

                    notify("Statut du service mis à jour.");

                } catch (error) {
                    notify(
                        "Modification impossible.",
                        true
                    );
                } finally {
                    toggleButton.disabled = false;
                }
            };

            actions.append(
                editButton,
                toggleButton
            );

            card.append(
                name,
                description,
                price,
                status,
                actions
            );

            list.appendChild(card);
        }

        function openEditor(service = null) {
            editor.replaceChildren();

            const form = element(
                "form", "", "service-form"
            );

            const heading = element(
                "h3",
                service
                    ? "Modifier le service"
                    : "Nouveau service"
            );

            form.appendChild(heading);

            function field(label, control) {
                const wrapper = element(
                    "label", "", "service-field"
                );

                wrapper.append(
                    element("span", label),
                    control
                );

                form.appendChild(wrapper);

                return control;
            }

            const name = document.createElement("input");

            name.type = "text";
            name.required = true;
            name.maxLength = 150;
            name.value = service?.name || "";

            field("Nom du service", name);

            const description =
                document.createElement("textarea");

            description.rows = 4;
            description.maxLength = 3000;
            description.value =
                service?.description || "";

            field("Description", description);

            const type = document.createElement("select");

            Object.entries(priceTypes).forEach(
                ([value, label]) => {
                    const option = element(
                        "option", label
                    );

                    option.value = value;
                    type.appendChild(option);
                }
            );

            type.value =
                service?.price_type || "fixed";

            field("Type de tarification", type);

            const price = document.createElement("input");

            price.type = "number";
            price.min = "0";
            price.step = "0.01";
            price.value = service?.price ?? "";

            field("Tarif (€)", price);

            function updatePriceField() {
                const onRequest =
                    type.value === "on_request";

                price.disabled = onRequest;
                price.required = !onRequest;
            }

            type.onchange = updatePriceField;
            updatePriceField();

            const order = document.createElement("input");

            order.type = "number";
            order.min = "0";
            order.max = "2147483647";
            order.step = "1";
            order.required = true;
            order.value =
                service?.display_order ?? 0;

            field("Ordre d'affichage", order);

            const saveButton = element(
                "button",
                "Enregistrer le service",
                "service-primary"
            );

            saveButton.type = "submit";

            const cancelButton = element(
                "button",
                "Annuler",
                "service-secondary"
            );

            cancelButton.type = "button";

            cancelButton.onclick = () => {
                editor.replaceChildren();
            };

            form.append(
                saveButton,
                cancelButton
            );

            form.onsubmit = async (event) => {
                event.preventDefault();

                const cleanName = name.value.trim();

                if (!cleanName) {
                    notify(
                        "Veuillez saisir un nom.",
                        true
                    );
                    return;
                }

                const payload = {
                    name: cleanName,
                    description:
                        description.value.trim(),
                    price:
                        type.value === "on_request"
                            ? null
                            : Number(price.value),
                    currency: "EUR",
                    price_type: type.value,
                    display_order:
                        Number(order.value)
                };

                saveButton.disabled = true;

                try {
                    let result;

                    if (service) {
                        result = await db
                            .from("services")
                            .update(payload)
                            .eq("id", service.id)
                            .select("id")
                            .single();
                    } else {
                        result = await db
                            .from("services")
                            .insert({
                                ...payload,
                                active: false
                            })
                            .select("id")
                            .single();
                    }

                    if (result.error) {
                        throw result.error;
                    }

                    editor.replaceChildren();

                    await loadServices();

                    if (
                        typeof refreshStats === "function"
                    ) {
                        await refreshStats();
                    }

                    notify(
                        "Service enregistré avec succès."
                    );

                } catch (error) {
                    notify(
                        "Impossible d'enregistrer le service.",
                        true
                    );
                } finally {
                    saveButton.disabled = false;
                }
            };

            editor.appendChild(form);

            editor.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

        addButton.onclick = () => {
            openEditor();
        };

        await loadServices();
    }

    window.MaloServices = {
        mount: mount
    };

})();
