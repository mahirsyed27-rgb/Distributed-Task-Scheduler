# Distributed Task Scheduler (CS Architecture & Distributed Systems Lab)

A high-performance C-based distributed task scheduler that orchestrates priority-driven workloads across independent worker nodes using POSIX threads, concurrent Skip List queuing, and length-prefixed TCP message framing. Includes a modern neo-brutalist editorial dashboard frontend built to strict reference specifications.

---

## 🏗️ Architecture & Core Components

1. **Master Scheduler (`src/scheduler.c`)**:
   - Multi-threaded POSIX server running on TCP port `8080`.
   - **Connection Listener Thread**: Accepts incoming worker sockets (up to 16 connection backlog).
   - **Worker Management Threads**: Spawns a dedicated thread per connected worker node (`handle_worker`).
   - **CLI Handler Thread**: Real-time interactive command dispatch with integer priority input.
   - **Thread-safe Logging**: Serialized disk writes to `logs/task_results.txt` protected by `log_mutex`.

2. **Skip List Priority Queue (`src/skiplist.c`, `include/skiplist.h`)**:
   - Probabilistic $O(\log n)$ priority queue with up to 6 indexing levels.
   - Nodes ordered strictly descending by numerical priority (highest priority at `header->forward[0]`).
   - Thread-safe access protected by POSIX `pthread_mutex_t`.
   - Dynamic upper level pruning upon node removal to maintain optimal traversal complexity.

3. **Worker Nodes (`src/worker.c`)**:
   - Lightweight client processes connecting to the Master across TCP.
   - Executes commands locally on the system via `popen()` / `pclose()`.
   - Captures standard output (`stdout`) and transmits framed response back to Master.

4. **TCP Length-Prefixed Framing Protocol (`src/protocol.c`, `include/protocol.h`)**:
   - Phase 2 message framing layer preventing TCP stream coalescing and fragmentation bugs.
   - Wire format: 4-byte big-endian length prefix header followed by message payload (up to 64 KB).
   - Handles partial POSIX `send()` and `recv()` calls transparently.

---

## 🖥️ Modern Editorial Frontend

Located in the `frontend/` directory, following the strict Neo-Brutalist design language:
- **Warm off-white background** (`#FAF9F3`) with subtle repeating dotted grid texture.
- **Pastel yellow hero container** (`#FFF08A`) with 3px black borders, squiggly accent underline, and hard offset shadows (`box-shadow: 8px 8px 0px #111111`).
- **Horizontal top navigation** with active yellow pill badge.
- **Live System Overview** with 4 key metrics cards.
- **Worker Network Diagram** showing Master $\rightarrow$ Skip List $\rightarrow$ Worker nodes with live busy/idle statuses.
- **Priority Queue Table** with search, status filters, and modal task dispatcher.
- **Deep Terminal Viewer** displaying captured `stdout` and packet framing details.
- **System Analytics** with clean priority and load distribution charts.
- **Architecture Pipeline** explaining end-to-end POSIX and TCP dataflow.
- **Live Simulation Engine** with pause/resume and step capabilities.

---

## 🚀 Getting Started

### 1. Compile the C Backend
```bash
make
```
This builds both `./scheduler` and `./worker`.

To run the master:
```bash
./scheduler
```

To connect workers (run in separate terminals):
```bash
./worker 127.0.0.1
```

### 2. Run the Frontend Dashboard
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

Or build for production:
```bash
npm run build
```
