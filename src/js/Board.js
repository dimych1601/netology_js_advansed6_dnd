export default class Board {
  constructor(container) {
    this.container = container;
    this.state = JSON.parse(localStorage.getItem("trello-state")) || [
      { title: "TODO", cards: [] },
      { title: "IN PROGRESS", cards: [] },
      { title: "DONE", cards: [] },
    ];
    this.draggedTask = null;
    this.ghostTask = null;
    this.originalTask = null;
    this.shiftX = 0;
    this.shiftY = 0;
  }

  init() {
    this.render();
    this.addEventListeners();
  }

  saveState() {
    const columns = this.container.querySelectorAll(".column");
    this.state = [];
    columns.forEach((column) => {
      const title = column.querySelector(".column-header").textContent;
      const cards = [];
      column
        .querySelectorAll(".card:not(.dragged):not(.ghost)")
        .forEach((card) => {
          cards.push(card.textContent.replace("×", ""));
        });
      this.state.push({ title, cards });
    });
    localStorage.setItem("trello-state", JSON.stringify(this.state));
  }

  render() {
    this.container.innerHTML = "";
    this.state.forEach((columnData) => {
      const column = document.createElement("div");
      column.classList.add("column");

      column.innerHTML = `
        <div class="column-header">${columnData.title}</div>
        <div class="cards-list"></div>
        <div class="add-card-wrapper">
          <div class="add-botton">+ Add another card</div>
          <div class="add-form">
            <textarea class="textarea" placeholder="Enter a title for this card..." rows="3"></textarea>
            <div class="actions">
              <button class="submit-botton">Add Card</button>
              <button class="cancel-botton">×</button>
            </div>
          </div>
        </div>
      `;

      const list = column.querySelector(".cards-list");
      columnData.cards.forEach((text) => {
        const card = this.createCardElement(text);
        list.appendChild(card);
      });

      this.container.appendChild(column);
    });
  }

  createCardElement(text) {
    const card = document.createElement("div");
    card.classList.add("card");
    card.textContent = text;

    const deleteBotton = document.createElement("div");
    deleteBotton.classList.add("delete-botton");
    deleteBotton.textContent = "×";

    deleteBotton.addEventListener("click", (e) => {
      e.stopPropagation();
      card.remove();
      this.saveState();
    });

    card.appendChild(deleteBotton);
    return card;
  }

  addEventListeners() {
    // Add Card Logic
    this.container.addEventListener("click", (e) => {
      if (e.target.classList.contains("add-botton")) {
        const wrapper = e.target.closest(".add-card-wrapper");
        e.target.style.display = "none";
        wrapper.querySelector(".add-form").classList.add("active");
        wrapper.querySelector(".textarea").focus();
      }

      if (e.target.classList.contains("cancel-botton")) {
        const wrapper = e.target.closest(".add-card-wrapper");
        wrapper.querySelector(".add-form").classList.remove("active");
        wrapper.querySelector(".add-botton").style.display = "block";
        wrapper.querySelector(".textarea").value = "";
      }

      if (e.target.classList.contains("submit-botton")) {
        const wrapper = e.target.closest(".add-card-wrapper");
        const textarea = wrapper.querySelector(".textarea");
        const text = textarea.value.trim();

        if (text) {
          const column = wrapper.closest(".column");
          const list = column.querySelector(".cards-list");
          list.appendChild(this.createCardElement(text));
          this.saveState();

          textarea.value = "";
          wrapper.querySelector(".add-form").classList.remove("active");
          wrapper.querySelector(".add-botton").style.display = "block";
        }
      }
    });

    // DnD Logic
    this.container.addEventListener("mousedown", this.onMouseDown.bind(this));
    document.addEventListener("mousemove", this.onMouseMove.bind(this));
    document.addEventListener("mouseup", this.onMouseUp.bind(this));
  }

  onMouseDown(e) {
    if (
      e.target.classList.contains("delete-botton") ||
      e.target.closest(".add-card-wrapper")
    ) {
      return;
    }

    const card = e.target.closest(".card");
    if (!card) return;

    e.preventDefault();
    this.originalTask = card;
    const rect = card.getBoundingClientRect();

    this.shiftX = e.clientX - rect.left;
    this.shiftY = e.clientY - rect.top;

    this.ghostTask = document.createElement("div");
    this.ghostTask.classList.add("ghost");
    this.ghostTask.style.height = `${rect.height}px`;
    this.ghostTask.style.width = `${rect.width}px`;

    card.parentNode.insertBefore(this.ghostTask, card);

    this.draggedTask = card.cloneNode(true);
    this.draggedTask.classList.add("dragged");
    this.draggedTask.style.width = `${rect.width}px`;
    this.draggedTask.style.height = `${rect.height}px`;

    document.body.appendChild(this.draggedTask);

    this.originalTask.style.display = "none";
    this.moveAt(e.pageX, e.pageY);
    document.body.classList.add("grabbing");
  }

  onMouseMove(e) {
    if (!this.draggedTask) return;
    this.moveAt(e.pageX, e.pageY);

    this.draggedTask.style.display = "none";
    const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
    this.draggedTask.style.display = "block";

    if (!elemBelow) return;

    const list = elemBelow.closest(".cards-list");
    const cardBelow = elemBelow.closest(".card");

    if (list) {
      if (cardBelow && cardBelow !== this.ghostTask) {
        const { top, height } = cardBelow.getBoundingClientRect();
        if (e.clientY < top + height / 2) {
          list.insertBefore(this.ghostTask, cardBelow);
        } else {
          list.insertBefore(this.ghostTask, cardBelow.nextElementSibling);
        }
      } else if (list.children.length === 0 || !cardBelow) {
        list.appendChild(this.ghostTask);
      }
    }
  }

  onMouseUp() {
    if (!this.draggedTask) return;

    this.ghostTask.parentNode.insertBefore(this.originalTask, this.ghostTask);
    this.originalTask.style.display = "block";
    this.ghostTask.remove();
    this.draggedTask.remove();

    this.draggedTask = null;
    this.ghostTask = null;
    this.originalTask = null;
    document.body.classList.remove("grabbing");

    this.saveState();
  }

  moveAt(pageX, pageY) {
    this.draggedTask.style.left = `${pageX - this.shiftX}px`;
    this.draggedTask.style.top = `${pageY - this.shiftY}px`;
  }
}
